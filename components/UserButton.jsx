'use client';

import { UserButton } from "@clerk/nextjs";

export default function UserButtonWrapper() {
  return (
    <div className="flex items-center justify-center p-2">
      <UserButton afterSignOutUrl="/" />
    </div>
  );
}
