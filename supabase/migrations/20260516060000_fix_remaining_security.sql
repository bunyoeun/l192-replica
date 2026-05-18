-- Fix is_admin() mutable search_path (prevents search_path injection attacks)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM profiles WHERE id = (SELECT auth.uid()) AND role = 'admin');
$$;

-- Revoke anon EXECUTE on SECURITY DEFINER functions not intended for public RPC
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM anon;
REVOKE EXECUTE ON FUNCTION public.reduce_stock_on_order() FROM anon;

-- Drop overly broad storage SELECT policies that allow file enumeration.
-- Public bucket URLs remain accessible via CDN without these RLS policies.
DROP POLICY IF EXISTS avatars_public_read ON storage.objects;
DROP POLICY IF EXISTS product_images_public_read ON storage.objects;

-- Revoke the PUBLIC (= all roles including anon) EXECUTE grant on SECURITY DEFINER functions
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.reduce_stock_on_order() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC;

-- is_admin() is used inside RLS policies; authenticated users need EXECUTE so the
-- policies can evaluate when they query protected tables.
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO service_role;
