import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase"

const supabase = createServerClient()

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const providerId = searchParams.get("providerId")

    if (!providerId) {
      return NextResponse.json({ error: "Provider ID required" }, { status: 400 })
    }

    // Get provider details
    const { data: provider, error: providerError } = await supabase
      .from("providers")
      .select("*")
      .eq("id", providerId)
      .single()

    if (providerError || !provider) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 })
    }

    // Generate slots for next 7 days
    const slots = []
    const today = new Date()

    for (let i = 1; i <= 7; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)

      const dayName = date.toLocaleDateString("en-US", { weekday: "long" }).toLowerCase()
      const workingHours = provider.working_hours[dayName]

      if (workingHours) {
        const startHour = Number.parseInt(workingHours.start.split(":")[0])
        const endHour = Number.parseInt(workingHours.end.split(":")[0])

        for (let hour = startHour; hour < endHour; hour++) {
          const formattedDate = date.toISOString().split("T")[0]
          const startTimeStr = `${hour.toString().padStart(2, "0")}:00`

          // Check if already booked
          const { data: existingAppointment } = await supabase
            .from("appointments")
            .select("id")
            .eq("provider_id", providerId)
            .eq("appointment_date", formattedDate)
            .eq("start_time", startTimeStr)
            .single()

          if (!existingAppointment) {
            slots.push({
              provider_id: provider.id,
              provider_name: provider.name,
              provider_location: provider.location,
              date: formattedDate,
              start_time: startTimeStr,
              end_time: `${(hour + 1).toString().padStart(2, "0")}:00`,
            })
          }
        }
      }
    }

    return NextResponse.json({ slots })
  } catch (error) {
    console.error("Slots fetch error:", error)
    return NextResponse.json({ error: "Fetch failed" }, { status: 500 })
  }
}
