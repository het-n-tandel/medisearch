import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase"

const supabase = createServerClient()

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const serviceType = searchParams.get("serviceType")
    const search = searchParams.get("search")

    let query = supabase.from("providers").select("*")

    if (serviceType) {
      query = query.eq("service_type", serviceType)
    }

    const { data: providers, error } = await query

    if (error) {
      console.error("Error fetching providers from Supabase:", error)
      return NextResponse.json({ error: "Fetch failed" }, { status: 500 })
    }

    // Client-side search filtering fallback if needed, or query search
    let filteredProviders = providers || []
    if (search) {
      const lowerSearch = search.toLowerCase()
      filteredProviders = filteredProviders.filter(
        (p) =>
          p.name.toLowerCase().includes(lowerSearch) ||
          p.location.toLowerCase().includes(lowerSearch) ||
          (p.specialization && p.specialization.toLowerCase().includes(lowerSearch))
      )
    }

    return NextResponse.json({ providers: filteredProviders })
  } catch (error) {
    console.error("Providers fetch error:", error)
    return NextResponse.json({ error: "Fetch failed" }, { status: 500 })
  }
}
