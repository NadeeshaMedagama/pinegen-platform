# Subscription Cancellation Logic - Grace Period Until Period End

## Overview

When a user cancels their subscription, they **keep access until the end of their current billing period** and are then downgraded to the "hobby" plan. This document explains the logic behind this behavior.

## Flow Diagram

```
User Clicks "Cancel Subscription"
         ↓
/api/subscription/cancel (POST)
         ↓
stripe.subscriptions.update() with cancel_at_period_end: true
         ↓
Subscription remains ACTIVE until period end
         ↓
Stripe sends customer.subscription.updated webhook (cancel_at_period_end: true)
         ↓
Database updated: cancelAtPeriodEnd: true, subscriptionStatus: "active"
         ↓
[User continues to have access during billing period]
         ↓
At period end: Stripe sends customer.subscription.deleted webhook
         ↓
/api/webhooks/stripe handler checks period end
         ↓
User downgraded to "hobby" ONLY after period ends
```

## Detailed Logic

### 1. Subscription Cancellation Endpoint

**File:** `app/api/subscription/cancel/route.ts`

When a user cancels their subscription:

1. **Scheduled Cancellation at Period End** (Line 74):

   ```typescript
   await stripe.subscriptions.update(subscriptionId, {
     cancel_at_period_end: true,
   });
   ```

   - This **schedules** the subscription for cancellation at the end of the billing period
   - The subscription remains **ACTIVE** until `current_period_end`
   - User keeps access to pro/business features until period ends
   - This is the correct behavior to allow users to use what they've paid for

2. **Database Updates** (Lines 130-174):
   - Updates `customers` collection with:
     - `subscriptionStatus: "active"` (keeps active until period ends)
     - `cancelAtPeriodEnd: true` (flags that cancellation is scheduled)
     - Keeps `subscriptionId` (subscription still exists)
   - Updates `userPackages` collection with:
     - `subscriptionCanceled: false` (not canceled yet, just scheduled)
     - `cancelAtPeriodEnd: true` (flags that cancellation is scheduled)
     - Keeps current `package` (pro/business) until period ends
     - Stores `nextBillDate` with period end date for reference

### 2. Stripe Webhook Handler

**File:** `app/api/webhooks/stripe/route.ts`

#### A. `customer.subscription.updated` Event (Lines 673-748)

When Stripe sends this event (e.g., when `cancel_at_period_end` is set):

1. **Period End Check**:

   ```typescript
   const periodEnd = subscription.current_period_end
     ? new Date(subscription.current_period_end * 1000)
     : null;
   const isPeriodEnded = periodEnd && now >= periodEnd;
   ```

2. **Status Management**:
   - If `cancel_at_period_end: true` and status is `active`: Keeps `subscriptionStatus: "active"` in database
   - Sets `cancelAtPeriodEnd: true` flag in both collections
   - Sets `subscriptionCanceled: false` (not canceled yet, just scheduled)
   - Stores period end date in `nextBillDate`

3. **No Immediate Downgrade**:
   - User keeps current package (pro/business) until period ends
   - Only downgrades if `status === 'canceled'` AND `isPeriodEnded === true`

#### B. `customer.subscription.deleted` Event (Lines 750-819)

When Stripe sends this event (at period end):

1. **Period End Verification** (Lines 769-797):

   ```typescript
   const periodEnd = deletedSubscription.current_period_end
     ? new Date(deletedSubscription.current_period_end * 1000)
     : null;
   const isPeriodEnded = periodEnd && now >= periodEnd;
   const shouldDowngrade =
     isPeriodEnded &&
     currentUserPackage &&
     (currentUserPackage.package === "pro" ||
       currentUserPackage.package === "business");
   ```

2. **Conditional Downgrade**:
   - Only downgrades if `isPeriodEnded === true`
   - Verifies billing period has actually ended before downgrading
   - Logs period end date and current time for debugging

3. **Database Updates**:
   - Sets `package: 'hobby'` in both `customers` and `userPackages` collections
   - Resets `billingType`, `activatedDate`, `nextBillDate`, `nextQuotaResetDate` to `null`
   - Resets usage limits:
     - `numberOfThreads` → max 1 (hobby limit)
     - `numberOfAICodeGenerations` → max 5 (hobby limit)

### 3. Secondary Check in User Packages Route

**File:** `app/api/user-packages/route.ts`

This route also checks for expired subscriptions (Lines 51-108):

1. **Period End Check with Cancel Flag** (Line 62):

   ```typescript
   const isScheduledForCancellation = userPackage.cancelAtPeriodEnd === true;
   const shouldDowngrade =
     now >= nextBilling &&
     (userPackage.subscriptionCanceled ||
       !userPackage.subscriptionId ||
       isScheduledForCancellation);
   ```

2. **Auto-Downgrade Logic**:
   - Checks if billing period has ended (`now >= nextBilling`)
   - Checks if subscription is canceled OR scheduled for cancellation (`cancelAtPeriodEnd`)
   - Only downgrades if period has ended AND one of the cancellation conditions is met
   - This is a **secondary safety check** that runs when users try to use features
   - Returns 403 error to inform user they've been downgraded

3. **Grace Period Respect**:
   - If `cancelAtPeriodEnd: true` but period hasn't ended yet, user keeps access
   - Logs when user has scheduled cancellation but period hasn't ended
   - Allows access until `nextBilling` date

## Key Improvements

### How Users Keep Access Until Period End

The updated implementation uses **`stripe.subscriptions.update()` with `cancel_at_period_end: true`** which:

- ✅ Schedules cancellation at period end (doesn't delete immediately)
- ✅ Keeps subscription active until `current_period_end`
- ✅ Triggers `customer.subscription.updated` webhook (not deleted yet)
- ✅ Webhook handler sets `cancelAtPeriodEnd: true` flag
- ✅ User keeps access to pro/business features until period ends
- ✅ Only downgrades when `customer.subscription.deleted` webhook fires (at period end)

### Expected vs Actual Behavior

**Expected (per user message):**

> "Your subscription has been canceled. You will keep access until the end of your current billing period."

**Actual Behavior (After Fix):**

- ✅ Subscription is scheduled for cancellation (not deleted immediately)
- ✅ User keeps pro/business package until period ends
- ✅ Access to pro/business features continues until `current_period_end`
- ✅ User is downgraded to hobby only after period ends
- ✅ Webhook handlers verify period end before downgrading

## Code Locations

### Primary Cancellation Logic

- **Cancellation Endpoint:** `app/api/subscription/cancel/route.ts` (Line 74)
- **Webhook Handler:** `app/api/webhooks/stripe/route.ts` (Lines 750-819)
- **Secondary Check:** `app/api/user-packages/route.ts` (Lines 51-108)

### Related Collections

- **customers** - Stores subscription status and package type
- **userPackages** - Stores package details, usage limits, and subscription flags

## Implementation Details

The fix has been implemented with the following changes:

1. **Changed cancellation method** in `app/api/subscription/cancel/route.ts`:

   ```typescript
   // Changed from immediate cancellation:
   // await stripe.subscriptions.cancel(subscriptionId);

   // To scheduled cancellation at period end:
   await stripe.subscriptions.update(subscriptionId, {
     cancel_at_period_end: true,
   });
   ```

2. **Updated webhook handlers** to check period end before downgrading:
   - `customer.subscription.updated`: Handles `cancel_at_period_end` flag, keeps status active
   - `customer.subscription.deleted`: Verifies `current_period_end` has passed before downgrading
   - Both handlers log period end dates for debugging

3. **Updated database flags**:
   - Set `cancelAtPeriodEnd: true` when cancellation is scheduled
   - Keep `subscriptionStatus: 'active'` until period ends
   - Set `subscriptionCanceled: false` until period ends
   - Store `nextBillDate` with period end date for reference

4. **Enhanced user-packages route**:
   - Checks `cancelAtPeriodEnd` flag in addition to `subscriptionCanceled`
   - Allows access if period hasn't ended yet, even if cancellation is scheduled
   - Only downgrades when period has ended AND cancellation conditions are met

## Summary

**Updated Behavior:** Users keep access until period end and are downgraded **only after the billing period ends**:

1. ✅ The cancellation endpoint calls `stripe.subscriptions.update()` with `cancel_at_period_end: true`
2. ✅ Subscription remains active until `current_period_end` date
3. ✅ Webhook handlers verify period end before downgrading
4. ✅ Database flags (`cancelAtPeriodEnd`, `subscriptionStatus: 'active'`) preserve access
5. ✅ User-packages route respects grace period and only blocks after period ends

**User Message Alignment:** The UI message correctly states users will "keep access until the end of your current billing period," and the implementation now matches this behavior.
