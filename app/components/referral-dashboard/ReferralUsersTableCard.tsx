"use client";

import React from "react";
import type { ReferralUserRow } from "@/lib/referral/getReferralDetails";
import { useSafeTranslation } from "@/app/lib/useSafeTranslation";
import ReferralExpandableCard from "./ReferralExpandableCard";
import ReferralStatusBadge from "./ReferralStatusBadge";

interface ReferralUsersTableCardProps {
  users: ReferralUserRow[];
  expanded: boolean;
  onToggle: () => void;
  suppressEmptyMessage?: boolean;
}

const ReferralUsersTableCard: React.FC<ReferralUsersTableCardProps> = ({
  users,
  expanded,
  onToggle,
  suppressEmptyMessage = false,
}) => {
  const { getTranslation } = useSafeTranslation("Referrals.dashboard.usersTable");
  const { getTranslation: getPlans } = useSafeTranslation(
    "Referrals.dashboard.plans",
  );

  return (
    <ReferralExpandableCard
      id="referral-users"
      title={getTranslation("title", "Referral users table")}
      expanded={expanded}
      onToggle={onToggle}
      showHeaderBorder={false}
    >
      {users.length === 0 && !suppressEmptyMessage ? (
        <p className="text-sm text-[#FCFAFA]/50 px-6 py-2">
          {getTranslation(
            "empty",
            "No referred users yet. Share your link to get started.",
          )}
        </p>
      ) : users.length === 0 ? null : (
        <>
          <div className="sm:hidden flex flex-col divide-y divide-[#5E5959]">
            {users.map((user) => (
              <div key={user.id} className="p-5 flex flex-col gap-3">
                <div className="flex justify-between items-start gap-3">
                  <span className="text-sm font-medium text-[#FFFFFF] break-all">
                    {user.email}
                  </span>
                  <ReferralStatusBadge status={user.status} />
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-[#D6E7FF]">
                    {getTranslation("planLabel", "Plan")}: {getPlans(user.planKey, user.plan)}
                  </span>
                  <span className="text-[#D6E7FF] font-medium">
                    {getTranslation("rewardCredits", "{count} credits", {
                      count: user.rewardCredits,
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#5E5959]">
                  <th className="pl-6 pr-4 pb-4 pt-1 text-sm font-medium text-[#767EF6]">
                    {getTranslation("user", "User")}
                  </th>
                  <th className="pr-4 pb-4 text-sm font-medium text-[#767EF6]">
                    {getTranslation("plan", "Plan")}
                  </th>
                  <th className="pr-4 pb-4 text-sm font-medium text-[#767EF6]">
                    {getTranslation("status", "Status")}
                  </th>
                  <th className="pr-6 pb-4 text-sm font-medium text-[#767EF6] text-right">
                    {getTranslation("reward", "Reward")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-[#5E5959] last:border-b-0">
                    <td className="pl-6 pr-4 py-4 text-sm text-[#FFFFFF] break-all font-normal">
                      {user.email}
                    </td>
                    <td className="pr-4 py-4 text-sm text-[#D6E7FF] font-normal whitespace-nowrap">
                      {getPlans(user.planKey, user.plan)}
                    </td>
                    <td className="pr-4 py-4">
                      <ReferralStatusBadge status={user.status} />
                    </td>
                    <td className="pr-6 py-4 text-sm text-[#D6E7FF] font-normal text-right whitespace-nowrap tabular-nums">
                      {getTranslation("rewardCredits", "{count} credits", {
                        count: user.rewardCredits,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </ReferralExpandableCard>
  );
};

export default ReferralUsersTableCard;
