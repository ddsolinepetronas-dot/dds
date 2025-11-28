import { supabase } from 'https://esm.sh/@supabase/supabase-js@2.76.1'

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS'
  }

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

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
    // Get request body
    const body = await req.json()
    const { userId, ddsSessionId, answers } = body

    if (!userId || !ddsSessionId || !answers || !Array.isArray(answers)) {
      return new Response(
        JSON.stringify({ error: 'Missing required parameters: userId, ddsSessionId, answers' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400 
        }
      )
    }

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

    // Verify the DDS session exists
    const { data: sessionData, error: sessionError } = await supabaseAdmin
      .from('dds_sessions')
      .select('id, questions_to_draw, passing_score')
      .eq('id', ddsSessionId)
      .single()

    if (sessionError || !sessionData) {
      return new Response(
        JSON.stringify({ error: 'DDS session not found' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 404 
        }
      )
    }

    // Get the questions for this session
    const { data: questionsData, error: questionsError } = await supabaseAdmin
      .from('dds_questions')
      .select('id, correct_answer')
      .eq('dds_session_id', ddsSessionId)

    if (questionsError) {
      return new Response(
        JSON.stringify({ error: 'Error fetching questions' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 500 
        }
      )
    }

    // Create a map of question IDs to correct answers
    const questionMap = new Map()
    questionsData.forEach(question => {
      questionMap.set(question.id, question.correct_answer)
    })

    // Calculate score
    let correctAnswers = 0
    const answersToInsert = []

    for (const answer of answers) {
      const { question_id, selected_answer } = answer
      const correctAnswer = questionMap.get(question_id)
      
      if (correctAnswer) {
        const isCorrect = selected_answer === correctAnswer
        if (isCorrect) correctAnswers++
        
        answersToInsert.push({
          question_id,
          selected_answer,
          is_correct: isCorrect
        })
      }
    }

    // Start a transaction-like process by inserting participation first
    const { data: participation, error: participationError } = await supabaseAdmin
      .from('dds_participations')
      .insert({
        dds_session_id: ddsSessionId,
        user_id: userId,
        employee_name: 'Anonymous Employee', // This should come from user profile
        score: correctAnswers,
        passing_score: sessionData.passing_score,
        passed: correctAnswers >= sessionData.passing_score,
        signature_data: 'signature-placeholder' // Replace with actual signature logic
      })
      .select()
      .single()

    if (participationError) {
      return new Response(
        JSON.stringify({ error: 'Error creating participation record' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 500 
        }
      )
    }

    // Insert answers with the participation ID
    const answersWithParticipation = answersToInsert.map(answer => ({
      ...answer,
      participation_id: participation.id
    }))

    const { error: answersError } = await supabaseAdmin
      .from('dds_answers')
      .insert(answersWithParticipation)

    if (answersError) {
      // If answers insertion fails, remove the participation record
      await supabaseAdmin
        .from('dds_participations')
        .delete()
        .eq('id', participation.id)
      
      return new Response(
        JSON.stringify({ error: 'Error saving answers' }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 500 
        }
      )
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Exam submitted successfully',
        participationId: participation.id,
        score: correctAnswers,
        totalQuestions: answersToInsert.length,
        passed: correctAnswers >= sessionData.passing_score
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    )
  } catch (error) {
    console.error('Error in submit-exam function:', error)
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