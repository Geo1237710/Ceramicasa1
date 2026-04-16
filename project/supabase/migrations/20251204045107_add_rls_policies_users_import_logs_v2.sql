/*
  # Add RLS Policies for Users and Import Logs Tables

  ## 1. Users Table Policies
    - Authenticated users can view their own profile
    - Authenticated users can update their own profile
    - Admins can view all users in their company
    - Admins can manage all users in their company
  
  ## 2. Import Logs Table Policies
    - Authenticated users can view their own import logs
    - Authenticated users can create import logs
    - Authenticated users can view import logs for their company brands
  
  ## 3. Brands, Companies, Formats Management Policies
    - Add policies for authenticated users to manage these entities
*/

-- ================================================
-- 1. USERS TABLE POLICIES
-- ================================================

-- Users can view their own profile
CREATE POLICY "Users can view own profile"
  ON users
  FOR SELECT
  TO authenticated
  USING (id = (select auth.uid()));

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON users
  FOR UPDATE
  TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()));

-- Admins can view all users in their company
CREATE POLICY "Admins can view company users"
  ON users
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM users admin
      WHERE admin.id = (select auth.uid())
      AND admin.role = 'admin'::user_role
      AND admin.company_id = users.company_id
    )
  );

-- Admins can manage all users in their company
CREATE POLICY "Admins can manage company users"
  ON users
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM users admin
      WHERE admin.id = (select auth.uid())
      AND admin.role = 'admin'::user_role
      AND admin.company_id = users.company_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM users admin
      WHERE admin.id = (select auth.uid())
      AND admin.role = 'admin'::user_role
      AND admin.company_id = users.company_id
    )
  );

-- ================================================
-- 2. IMPORT LOGS TABLE POLICIES
-- ================================================

-- Users can view their own import logs
CREATE POLICY "Users can view own import logs"
  ON import_logs
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- Users can create import logs
CREATE POLICY "Users can create import logs"
  ON import_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

-- Users can view import logs for their company brands
CREATE POLICY "Users can view company import logs"
  ON import_logs
  FOR SELECT
  TO authenticated
  USING (
    brand_id IN (
      SELECT b.id
      FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = (select auth.uid())
    )
  );

-- ================================================
-- 3. BRANDS, COMPANIES, FORMATS MANAGEMENT POLICIES
-- ================================================

-- Authenticated users can manage brands in their company
CREATE POLICY "Users can manage company brands"
  ON brands
  FOR ALL
  TO authenticated
  USING (
    company_id IN (
      SELECT u.company_id
      FROM users u
      WHERE u.id = (select auth.uid())
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT u.company_id
      FROM users u
      WHERE u.id = (select auth.uid())
    )
  );

-- Authenticated users can manage their company
CREATE POLICY "Users can manage own company"
  ON companies
  FOR ALL
  TO authenticated
  USING (
    id IN (
      SELECT u.company_id
      FROM users u
      WHERE u.id = (select auth.uid())
    )
  )
  WITH CHECK (
    id IN (
      SELECT u.company_id
      FROM users u
      WHERE u.id = (select auth.uid())
    )
  );

-- Authenticated users can manage formats for brands in their company
CREATE POLICY "Users can manage company formats"
  ON formats
  FOR ALL
  TO authenticated
  USING (
    brand_id IN (
      SELECT b.id
      FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = (select auth.uid())
    )
  )
  WITH CHECK (
    brand_id IN (
      SELECT b.id
      FROM brands b
      JOIN users u ON b.company_id = u.company_id
      WHERE u.id = (select auth.uid())
    )
  );