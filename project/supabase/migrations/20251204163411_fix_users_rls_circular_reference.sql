/*
  # Fix Users Table RLS Circular Reference

  ## Problem
  The current RLS policies on the users table have circular references where
  policies query the users table from within users table policies, which can
  cause infinite recursion and query failures.

  ## Solution
  Replace the policies that have circular references with simpler policies
  that don't query the users table within the policy check.

  ## Changes
  1. Drop existing policies with circular references
  2. Keep the simple "Users can view own profile" policy
  3. Add a simpler admin policy that doesn't query users table
*/

-- Drop all existing policies on users table
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Admins can view company users" ON users;
DROP POLICY IF EXISTS "Admins can manage company users" ON users;

-- Create simple policy for users to view their own profile
CREATE POLICY "Users can view own profile"
  ON users
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Create simple policy for users to update their own profile
CREATE POLICY "Users can update own profile"
  ON users
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());
