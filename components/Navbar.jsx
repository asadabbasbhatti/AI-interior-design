'use client';

import Link from 'next/link';
import { useUser } from '@clerk/nextjs';
import { Button } from './ui/button';
import UserButtonWrapper from './UserButton';

export default function Navbar() {
  const { isSignedIn } = useUser();

  return (
    <nav className="border-b border-gray-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/" className="text-xl font-bold text-gray-900">
              AI Interior Design
            </Link>
          </div>
          
          <div className="flex items-center space-x-4">
            {isSignedIn ? (
              <UserButtonWrapper />
            ) : (
              <div className="flex space-x-2">
                <Button variant="outline" asChild>
                  <Link href="/sign-in">Sign in</Link>
                </Button>
                <Button asChild>
                  <Link href="/sign-up">Sign up</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
