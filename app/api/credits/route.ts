import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase"

const supabase = createServerClient()


export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 })
    }

    // Query database for credits
    let { data: profile } = await supabase
      .from("user_credits")
      .select("credits")
      .eq("user_id", userId)
      .single()

    if (!profile) {
      // Create profile with default 10 credits if it does not exist
      const { data: newProfile, error: insertError } = await supabase
        .from("user_credits")
        .insert({ user_id: userId, credits: 10 })
        .select("credits")
        .single()

      if (insertError) {
        console.error("Error creating user credits in Supabase:", insertError)
        return NextResponse.json({ credits: 10 })
      }
      profile = newProfile
    }

    const credits = profile ? profile.credits : 10
    return NextResponse.json({ credits })
  } catch (error) {
    console.error("Credits fetch error:", error)
    return NextResponse.json({ error: "Fetch failed" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, action, amount } = await request.json()

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 })
    }

    // Get current credits
    const { data: profile } = await supabase
      .from("user_credits")
      .select("credits")
      .eq("user_id", userId)
      .single()

    const currentCredits = profile ? profile.credits : 10
    let newCredits: number

    switch (action) {
      case "add":
        newCredits = currentCredits + (amount || 0)
        break
      case "deduct":
        newCredits = Math.max(0, currentCredits - (amount || 1))
        break
      case "set":
        newCredits = amount || 0
        break
      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 })
    }

    // Save update to Supabase
    const { error: updateError } = await supabase
      .from("user_credits")
      .upsert({ user_id: userId, credits: newCredits, updated_at: new Date().toISOString() })

    if (updateError) {
      console.error("Error updating user credits in Supabase:", updateError)
      return NextResponse.json({ error: "Update failed" }, { status: 500 })
    }

    return NextResponse.json({ success: true, credits: newCredits })
  } catch (error) {
    console.error("Credits update error:", error)
    return NextResponse.json({ error: "Update failed" }, { status: 500 })
  }
}

