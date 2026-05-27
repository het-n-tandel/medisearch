import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase"

const supabase = createServerClient()


export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const required = ["user_id", "provider_id", "appointment_date", "start_time", "end_time"]
    for (const field of required) {
      if (!body[field]) {
        return NextResponse.json({ error: `Missing ${field}` }, { status: 400 })
      }
    }

    // Check credits before creating appointment
    let { data: profile } = await supabase
      .from("user_credits")
      .select("credits")
      .eq("user_id", body.user_id)
      .single()

    if (!profile) {
      const { data: newProfile } = await supabase
        .from("user_credits")
        .insert({ user_id: body.user_id, credits: 10 })
        .select("credits")
        .single()
      profile = newProfile
    }

    const currentCredits = profile ? profile.credits : 10

    if (currentCredits <= 0) {
      return NextResponse.json({ error: "Insufficient credits to book an appointment" }, { status: 402 })
    }

    const appointmentId = `apt-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`

    const appointmentData = {
      id: appointmentId,
      user_id: body.user_id,
      provider_id: body.provider_id,
      appointment_date: body.appointment_date,
      start_time: body.start_time,
      end_time: body.end_time,
      status: "scheduled",
      service_type: body.service_type || "consultation",
      notes: body.notes || "Voice booking",
      booking_method: "voice",
    }

    // Insert into Supabase appointments table
    const { error: insertError } = await supabase
      .from("appointments")
      .insert(appointmentData)

    if (insertError) {
      console.error("Error creating appointment in Supabase:", insertError)
      return NextResponse.json({ error: "Creation failed" }, { status: 500 })
    }

    // Deduct 1 credit
    const remainingCredits = Math.max(0, currentCredits - 1)
    const { error: creditError } = await supabase
      .from("user_credits")
      .upsert({ user_id: body.user_id, credits: remainingCredits, updated_at: new Date().toISOString() })

    if (creditError) {
      console.error("Failed to deduct user credit on booking:", creditError)
    }

    // Fetch the newly created appointment with related provider details joined
    const { data: appointment, error: fetchError } = await supabase
      .from("appointments")
      .select("*, provider:providers(name, location)")
      .eq("id", appointmentId)
      .single()

    if (fetchError) {
      console.error("Error fetching newly created appointment:", fetchError)
    }

    return NextResponse.json({ 
      success: true, 
      appointment: appointment || appointmentData,
      remainingCredits
    })
  } catch (error) {
    console.error("Appointment creation error:", error)
    return NextResponse.json({ error: "Creation failed" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 })
    }

    // Fetch all user appointments from database joining related provider details
    const { data: appointments, error } = await supabase
      .from("appointments")
      .select("*, provider:providers(name, location)")
      .eq("user_id", userId)
      .order("appointment_date", { ascending: true })

    if (error) {
      console.error("Error fetching appointments from Supabase:", error)
      return NextResponse.json({ error: "Fetch failed" }, { status: 500 })
    }

    return NextResponse.json({ appointments: appointments || [] })
  } catch (error) {
    console.error("Appointments fetch error:", error)
    return NextResponse.json({ error: "Fetch failed" }, { status: 500 })
  }
}

