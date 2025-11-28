import { supabase } from 'https://esm.sh/@supabase/supabase-js@2.76.1'

Deno.serve(async (req) => {
  // Define CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  }

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // Only allow POST requests
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 405 
      }
    )
  }

  try {
    // Initialize Supabase client with service role key for full access
    const supabaseAdmin = supabase.createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false
        }
      }
    )

    // Get admin user by email
    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.getUserByEmail('adm@adm.com')
    
    if (userError) {
      console.error('Error fetching user:', userError)
      return new Response(
        JSON.stringify({ error: `User not found: ${userError.message}` }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 404 
        }
      )
    }

    if (!userData || !userData.user) {
      return new Response(
        JSON.stringify({ error: 'Admin user not found' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 404 
        }
      )
    }

    const adminUser = userData.user

    // Verify that this user is indeed an admin by checking the user_roles table
    const { data: roleData, error: roleError } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', adminUser.id)
      .eq('role', 'admin')
      .single()

    if (roleError || !roleData) {
      return new Response(
        JSON.stringify({ error: 'User is not an admin' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 403 
        }
      )
    }

    // Update user password
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      adminUser.id,
      { password: '12345678' }
    )

    if (updateError) {
      console.error('Error updating user password:', updateError)
      throw updateError
    }

    // Create/update profile for the admin user
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert({
        user_id: adminUser.id,
        full_name: 'Administrador',
        position: 'System Administrator',
        sector: 'IT'
      }, { onConflict: 'user_id' })

    if (profileError) {
      console.error('Error updating profile:', profileError)
      throw profileError
    }

    // Ensure admin role is properly set
    const { error: roleUpdateError } = await supabaseAdmin
      .from('user_roles')
      .upsert({
        user_id: adminUser.id,
        role: 'admin' as const
      }, { onConflict: 'user_id,role' })

    if (roleUpdateError) {
      console.error('Error updating role:', roleUpdateError)
      throw roleUpdateError
    }

    // Log the successful update (for audit purposes)
    console.log(`Admin user ${adminUser.email} (ID: ${adminUser.id}) password updated successfully`)

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Admin user updated successfully',
        userId: adminUser.id 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )
  } catch (error) {
    console.error('Error in update-admin-password function:', error)
    const message = error instanceof Error ? error.message : 'Unknown error occurred'
    return new Response(
      JSON.stringify({ error: message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    )
  }
})
