import { supabase } from 'https://esm.sh/@supabase/supabase-js@2.76.1'

/// <reference types="https://esm.sh/@supabase/functions-js@2/src/edge-runtime.d.ts" />

Deno.serve(async (req) => {
  // Define CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
  }

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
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

    // Check if admin user already exists
    const { data: existingUsers, error: searchError } = await supabaseAdmin
      .from('auth.users')
      .select('id, email')
      .eq('email', 'adm@adm.com')

    if (searchError) {
      throw new Error(`Error searching for existing user: ${searchError.message}`)
    }

    if (existingUsers && existingUsers.length > 0) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Admin user already exists',
          userId: existingUsers[0].id
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200
        }
      )
    }

    // Create admin user using the Auth Admin API
    const { data: userData, error: userError } = await supabaseAdmin.auth.admin.createUser({
      email: 'adm@adm.com',
      password: '12345678',
      email_confirm: true,
      user_metadata: {
        full_name: 'Administrador',
        role: 'admin'
      }
    })

    if (userError) {
      if (userError.message.includes('User already registered')) {
        // If user exists, get the existing user
        const { data: users, error: fetchError } = await supabaseAdmin.auth.admin.listUsers()
        if (fetchError) throw fetchError
        const existingUser = users.users.find(u => u.email === 'adm@adm.com')
        if (!existingUser) throw new Error('User not found')

        // Update their password and assign admin role
        const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
          existingUser.id,
          { password: '12345678' }
        )
        if (updateError) throw updateError

        // Create/update profile
        const { error: profileError } = await supabaseAdmin
          .from('profiles')
          .upsert({
            user_id: existingUser.id,
            full_name: 'Administrador',
            position: 'System Administrator',
            sector: 'IT'
          }, { onConflict: 'user_id' })

        if (profileError) throw profileError

        // Create/update admin role
        const { error: roleError } = await supabaseAdmin
          .from('user_roles')
          .upsert({
            user_id: existingUser.id,
            role: 'admin'
          }, { onConflict: 'user_id,role' })

        if (roleError) throw roleError

        return new Response(
          JSON.stringify({
            success: true,
            message: 'Admin user updated successfully',
            userId: existingUser.id
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200
          }
        )
      }
      throw userError
    }

    if (!userData || !userData.user) {
      throw new Error('User creation failed: No user data returned')
    }

    // Create profile for the admin user
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        user_id: userData.user.id,
        full_name: 'Administrador',
        position: 'System Administrator',
        sector: 'IT'
      })

    if (profileError) {
      // If profile creation fails, delete the user to avoid orphaned records
      await supabaseAdmin.auth.admin.deleteUser(userData.user.id)
      throw profileError
    }

    // Assign admin role
    const { error: roleError } = await supabaseAdmin
      .from('user_roles')
      .insert({
        user_id: userData.user.id,
        role: 'admin' as const
      })

    if (roleError) {
      // If role assignment fails, delete the user and profile to maintain consistency
      await supabaseAdmin.auth.admin.deleteUser(userData.user.id)
      await supabaseAdmin
        .from('profiles')
        .delete()
        .eq('user_id', userData.user.id)
      throw roleError
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Admin user created successfully',
        userId: userData.user.id
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )
  } catch (error) {
    console.error('Error in create-admin function:', error)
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
