# Cancel Subscription Flow Documentation

## Issue Summary

### TypeScript Type Error

**Problem:** The Stripe TypeScript package (`stripe@^18.0.0`) doesn't include `current_period_end` in the `Stripe.Subscription` type definition, even though this property exists at runtime in the Stripe API response.

**Error Message:**
```
Property 'current_period_end' does not exist on type 'Subscription'.
```

**Solution:** Use bracket notation (`subscription["current_period_end"]`) instead of dot notation (`subscription.current_period_end`) to bypass TypeScript's strict property checking while maintaining runtime functionality.

**Files Fixed:**
- `app/api/subscription/cancel/route.ts` (6 occurrences)
- `app/api/webhooks/stripe/route.ts` (4 occurrences)

---

## Cancel Subscription Flow

### Overview

When a user cancels their subscription, the system implements a **grace period** where the user retains access to their current plan (pro/business) until the end of their current billing period. Only after the billing period ends is the user downgraded to the "hobby" plan.

### Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│  User Initiates Cancellation                                │
│  POST /api/subscription/cancel                              │
│  Body: { email: "user@example.com" }                        │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  1. Lookup Subscription ID                                  │
│     - Check userPackages collection                         │
│     - Fallback to customers collection                      │
│     - Return 404 if no subscription found                    │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  2. Retrieve Subscription from Stripe                       │
│     stripe.subscriptions.retrieve(subscriptionId)           │
│     - Get current status                                    │
│     - Get current_period_end (using bracket notation)        │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  3. Check Subscription State                                │
│     ┌─────────────────────────────────────┐                 │
│     │ Already Canceled?                   │                 │
│     │ OR cancel_at_period_end = true?     │                 │
│     └───────────┬─────────────────────────┘                 │
│                 │                                            │
│         ┌───────┴────────┐                                  │
│         │ YES            │ NO                                │
│         ▼                ▼                                  │
│     Update DB only    Schedule Cancellation                 │
│     Return early      (Step 4)                              │
└─────────────────────────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  4. Schedule Cancellation at Period End                     │
│     stripe.subscriptions.update(subscriptionId, {           │
│       cancel_at_period_end: true                            │
│     })                                                       │
│     - Subscription remains ACTIVE                            │
│     - Will cancel at current_period_end                      │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  5. Update Database (Grace Period Active)                    │
│     customers collection:                                   │
│     - subscriptionStatus: "active"                         │
│     - cancelAtPeriodEnd: true                               │
│                                                              │
│     userPackages collection:                                │
│     - subscriptionCanceled: false                            │
│     - cancelAtPeriodEnd: true                               │
│     - nextBillDate: periodEndDate                           │
│     - package: unchanged (pro/business)                     │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  6. Return Success Response                                 │
│     "Subscription has been canceled successfully.           │
│      Your access will continue until the end of the         │
│      current billing period."                               │
└─────────────────────────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  [User continues to have access during billing period]      │
│  - Can use pro/business features                             │
│  - Subscription status: "active"                            │
│  - cancelAtPeriodEnd: true                                  │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  7. At Period End: Stripe Webhook                            │
│     customer.subscription.deleted event                     │
│     - Fires when current_period_end is reached                │
│     - Subscription is deleted by Stripe                      │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  8. Webhook Handler: Verify Period End                      │
│     /api/webhooks/stripe                                    │
│     - Check: now >= current_period_end                      │
│     - Verify period has actually ended                      │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│  9. Downgrade to Basic Plan                                 │
│     customers collection:                                   │
│     - package: "hobby"                                      │
│     - subscriptionStatus: "canceled"                        │
│     - subscriptionId: null                                  │
│                                                              │
│     userPackages collection:                               │
│     - package: "hobby"                                      │
│     - subscriptionCanceled: true                            │
│     - cancelAtPeriodEnd: false                              │
│     - billingType: null                                    │
│     - numberOfThreads: min(current, 1)                     │
│     - numberOfAICodeGenerations: min(current, 5)           │
└─────────────────────────────────────────────────────────────┘
```

---

## API Endpoint Details

### POST `/api/subscription/cancel`

**Request:**
```json
{
  "email": "user@example.com"
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Subscription has been canceled successfully. Your access will continue until the end of the current billing period."
}
```

**Response (Error - No Subscription):**
```json
{
  "error": "No active subscription found."
}
```

**Response (Error - Stripe Error):**
```json
{
  "error": "Failed to cancel subscription: [error message]"
}
```

---

## Code Flow Details

### Step 1: Subscription Lookup

```typescript
// First, try to get subscriptionId from userPackages
const userPackage = await db.collection("userPackages").findOne({ email });
let subscriptionId = userPackage?.subscriptionId;

// Fallback to customers collection if not found in userPackages
if (!subscriptionId) {
  const customer = await db.collection("customers").findOne({ email });
  subscriptionId = customer?.subscriptionId;
}

if (!subscriptionId) {
  return NextResponse.json(
    { error: "No active subscription found." },
    { status: 404 }
  );
}
```

### Step 2: Retrieve Subscription from Stripe

```typescript
const subscription = (await stripe.subscriptions.retrieve(
  subscriptionId
)) as Stripe.Subscription;

// Use bracket notation to access current_period_end
periodEndDate = subscription["current_period_end"]
  ? new Date(subscription["current_period_end"] * 1000)
  : null;
```

**Note:** Bracket notation is used because TypeScript doesn't recognize `current_period_end` in the type definition, even though it exists at runtime.

### Step 3: Handle Already Canceled/Scheduled Subscriptions

```typescript
if (
  subscription.status === "canceled" ||
  subscription.cancel_at_period_end
) {
  if (subscription.status === "canceled") {
    const now = new Date();
    const periodEnd = subscription["current_period_end"]
      ? new Date(subscription["current_period_end"] * 1000)
      : null;
    const isPeriodEnded = periodEnd && now > periodEnd;

    if (isPeriodEnded) {
      // Period has ended, downgrade immediately
      // ... downgrade logic ...
    } else {
      // Period hasn't ended yet, keep subscription active
      // ... keep active logic ...
    }
  } else {
    // Already scheduled for cancellation at period end
    // ... update flags only ...
  }
  
  return NextResponse.json({ success: true, message: "..." });
}
```

### Step 4: Schedule Cancellation

```typescript
// Schedule cancellation at period end instead of immediate cancellation
await stripe.subscriptions.update(subscriptionId, {
  cancel_at_period_end: true,
});
```

**Key Point:** This keeps the subscription **active** until `current_period_end`. The subscription is not deleted immediately.

### Step 5: Update Database for Grace Period

```typescript
// Update customers collection
const customerUpdate = {
  subscriptionStatus: "active", // Keep as active until period ends
  cancelAtPeriodEnd: true,       // Flag that cancellation is scheduled
  updatedAt: getUTCTimeString(),
};

// Update userPackages collection
const packageUpdate = {
  subscriptionCanceled: false,    // Not canceled yet, just scheduled
  cancelAtPeriodEnd: true,       // Flag that cancellation is scheduled
  lastUpdated: getUTCTimeString(),
};

// Store period end date for reference
if (periodEndDate) {
  packageUpdate.nextBillDate = periodEndDate.toISOString();
}
```

---

## Webhook Handler Flow

### `customer.subscription.updated` Event

**Triggered when:**
- `cancel_at_period_end` is set to `true`
- Subscription status changes
- Subscription metadata is updated

**Handler Logic:**
```typescript
const subscription = event.data.object as Stripe.Subscription;
const periodEnd = subscription["current_period_end"]
  ? new Date(subscription["current_period_end"] * 1000)
  : null;
const isPeriodEnded = periodEnd && now >= periodEnd;

// Only downgrade if status is 'canceled' AND period has ended
const shouldDowngrade =
  subscription.status === "canceled" &&
  isPeriodEnded &&
  currentUserPackage &&
  (currentUserPackage.package === "pro" ||
    currentUserPackage.package === "business");

if (shouldDowngrade) {
  // Downgrade to hobby
} else {
  // Keep active, just update flags
  customerUpdate.subscriptionStatus = "active";
  customerUpdate.cancelAtPeriodEnd = true;
}
```

### `customer.subscription.deleted` Event

**Triggered when:**
- Subscription reaches `current_period_end` and is deleted by Stripe
- This is the final event in the cancellation flow

**Handler Logic:**
```typescript
const deletedSubscription = event.data.object as Stripe.Subscription;

// Verify period has actually ended
const periodEnd = deletedSubscription["current_period_end"]
  ? new Date(deletedSubscription["current_period_end"] * 1000)
  : null;
const isPeriodEnded = periodEnd && now >= periodEnd;

// Only downgrade if period has ended
const shouldDowngrade =
  isPeriodEnded &&
  currentUserPackage &&
  (currentUserPackage.package === "pro" ||
    currentUserPackage.package === "business");

if (shouldDowngrade) {
  // Downgrade to hobby
  // Reset usage limits
  // Clear subscription data
}
```

---

## Database Schema Updates

### `customers` Collection

**During Grace Period (cancelAtPeriodEnd: true):**
```javascript
{
  email: "user@example.com",
  subscriptionStatus: "active",        // Still active
  subscriptionId: "sub_xxx",          // Still exists
  cancelAtPeriodEnd: true,            // Scheduled for cancellation
  package: "pro",                     // Still pro/business
  updatedAt: "2024-01-15T10:00:00Z"
}
```

**After Period End:**
```javascript
{
  email: "user@example.com",
  subscriptionStatus: "canceled",     // Now canceled
  subscriptionId: null,                // Removed
  cancelAtPeriodEnd: false,            // No longer scheduled
  package: "hobby",                    // Downgraded
  updatedAt: "2024-02-01T00:00:00Z"
}
```

### `userPackages` Collection

**During Grace Period:**
```javascript
{
  email: "user@example.com",
  package: "pro",                      // Still pro/business
  subscriptionId: "sub_xxx",           // Still exists
  subscriptionCanceled: false,        // Not canceled yet
  cancelAtPeriodEnd: true,             // Scheduled for cancellation
  nextBillDate: "2024-02-01T00:00:00Z", // Period end date
  billingType: "monthly",              // Still has billing type
  lastUpdated: "2024-01-15T10:00:00Z"
}
```

**After Period End:**
```javascript
{
  email: "user@example.com",
  package: "hobby",                    // Downgraded
  subscriptionId: null,                // Removed
  subscriptionCanceled: true,           // Now canceled
  cancelAtPeriodEnd: false,            // No longer scheduled
  nextBillDate: null,                  // Cleared
  billingType: null,                   // Cleared
  numberOfThreads: 1,                  // Reset to hobby limit
  numberOfAICodeGenerations: 5,       // Reset to hobby limit
  lastUpdated: "2024-02-01T00:00:00Z"
}
```

---

## Edge Cases & Error Handling

### 1. Subscription Already Canceled

**Scenario:** User tries to cancel an already canceled subscription.

**Handling:**
- Check if `subscription.status === "canceled"`
- Check if period has ended
- If period ended: Downgrade immediately
- If period not ended: Keep active until period end

### 2. Subscription Already Scheduled for Cancellation

**Scenario:** User tries to cancel when `cancel_at_period_end` is already `true`.

**Handling:**
- Return success message indicating it's already scheduled
- Update database flags (idempotent operation)
- No Stripe API call needed

### 3. Subscription Not Found in Stripe

**Scenario:** Subscription ID exists in database but not in Stripe.

**Handling:**
```typescript
catch (stripeError: any) {
  if (
    stripeError.code === "resource_missing" ||
    stripeError.message?.includes("canceled")
  ) {
    // Try to get period end date from fallback retrieval
    // Update database to mark as canceled
  } else {
    // Return error for other failures
    return NextResponse.json(
      { error: `Failed to cancel subscription: ${stripeError.message}` },
      { status: 500 }
    );
  }
}
```

### 4. Period End Verification

**Scenario:** Webhook fires but period hasn't actually ended yet.

**Handling:**
- Always verify `now >= current_period_end` before downgrading
- Log period end date and current time for debugging
- Only downgrade if period has actually ended

---

## Testing Scenarios

### Test Case 1: Normal Cancellation Flow

1. User has active pro subscription (billing period ends Feb 1)
2. User cancels on Jan 15
3. **Expected:**
   - Subscription remains active until Feb 1
   - User keeps pro features until Feb 1
   - On Feb 1, user is downgraded to hobby

### Test Case 2: Cancel Already Canceled Subscription

1. User cancels subscription
2. User tries to cancel again before period ends
3. **Expected:**
   - Returns message: "Subscription is already scheduled for cancellation at period end."
   - No duplicate Stripe API calls
   - Database flags remain unchanged

### Test Case 3: Cancel After Period Ended

1. Subscription was canceled and period has ended
2. User tries to cancel again
3. **Expected:**
   - Returns message: "Subscription is already canceled."
   - User is already on hobby plan
   - No further action needed

### Test Case 4: Webhook Timing

1. Subscription scheduled for cancellation
2. Webhook fires before period end
3. **Expected:**
   - No downgrade occurs
   - Flags updated but package remains pro/business
   - User keeps access until period end

---

## Key Implementation Notes

### 1. Bracket Notation for TypeScript

Always use bracket notation when accessing `current_period_end`:

```typescript
// ✅ Correct
const periodEnd = subscription["current_period_end"]
  ? new Date(subscription["current_period_end"] * 1000)
  : null;

// ❌ Incorrect (TypeScript error)
const periodEnd = subscription.current_period_end
  ? new Date(subscription.current_period_end * 1000)
  : null;
```

### 2. Grace Period Logic

The system ensures users get full value for their paid period:

- ✅ Subscription remains **active** until period ends
- ✅ User keeps **pro/business** package until period ends
- ✅ Access to **premium features** continues until period ends
- ✅ Downgrade happens **only after** period ends

### 3. Database Flag Management

**Flags during grace period:**
- `subscriptionStatus: "active"` - Subscription is still active
- `cancelAtPeriodEnd: true` - Cancellation is scheduled
- `subscriptionCanceled: false` - Not canceled yet, just scheduled
- `package: "pro"` or `"business"` - Still on premium plan

**Flags after period end:**
- `subscriptionStatus: "canceled"` - Now canceled
- `cancelAtPeriodEnd: false` - No longer scheduled
- `subscriptionCanceled: true` - Now canceled
- `package: "hobby"` - Downgraded

### 4. Period End Verification

Always verify the period has actually ended before downgrading:

```typescript
const now = new Date();
const periodEnd = subscription["current_period_end"]
  ? new Date(subscription["current_period_end"] * 1000)
  : null;
const isPeriodEnded = periodEnd && now >= periodEnd;

// Only downgrade if period has ended
if (isPeriodEnded && shouldDowngrade) {
  // Downgrade logic
}
```

---

## Related Files

- **Cancellation Endpoint:** `app/api/subscription/cancel/route.ts`
- **Webhook Handler:** `app/api/webhooks/stripe/route.ts`
  - `customer.subscription.updated` event handler
  - `customer.subscription.deleted` event handler
- **Secondary Check:** `app/api/user-packages/route.ts` (period end verification)
- **Existing Documentation:** `SUBSCRIPTION_CANCELLATION_LOGIC.md`

---

## Summary

The cancel subscription flow implements a **grace period** where users retain access to their premium plan until the end of their billing period. The implementation:

1. ✅ Schedules cancellation at period end (doesn't delete immediately)
2. ✅ Keeps subscription active until `current_period_end`
3. ✅ Maintains database flags to track cancellation state
4. ✅ Verifies period end before downgrading
5. ✅ Handles edge cases and errors gracefully
6. ✅ Uses bracket notation to work around TypeScript type limitations

This ensures users get full value for their paid subscription period while providing a smooth cancellation experience.

