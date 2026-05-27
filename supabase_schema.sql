-- ==========================================
-- Supabase Schema for VoiceSchedule AI
-- Copy and paste this into the Supabase SQL Editor
-- ==========================================

-- 1. Create Providers Table
CREATE TABLE IF NOT EXISTS providers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    service_type TEXT NOT NULL, -- e.g., 'doctor', 'dentist', 'beauty_salon', 'consultant'
    working_hours JSONB NOT NULL, -- JSON structure defining daily availability hours
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create Appointments Table
CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY,
    provider_id TEXT REFERENCES providers(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    appointment_date DATE NOT NULL,
    start_time TEXT NOT NULL, -- e.g., '09:00'
    end_time TEXT NOT NULL, -- e.g., '10:00'
    status TEXT NOT NULL DEFAULT 'scheduled', -- e.g., 'scheduled', 'confirmed', 'cancelled'
    service_type TEXT NOT NULL,
    notes TEXT,
    booking_method TEXT DEFAULT 'voice',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create Adaptive Data Kernel (ADK) Patterns Table
CREATE TABLE IF NOT EXISTS adk_patterns (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    pattern_type TEXT NOT NULL, -- e.g., 'time_preference', 'service_preference'
    pattern_data JSONB NOT NULL,
    usage_count INTEGER DEFAULT 1,
    confidence_score NUMERIC(3,2) DEFAULT 0.70,
    last_used TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_user_pattern UNIQUE(user_id, pattern_type)
);

-- 4. Create Agent Communications Table
CREATE TABLE IF NOT EXISTS agent_communications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id TEXT NOT NULL,
    agent_type TEXT NOT NULL,
    message_type TEXT NOT NULL,
    message_content JSONB NOT NULL,
    priority_level INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Seed Mock Providers (Optional)
INSERT INTO providers (id, name, location, service_type, working_hours)
VALUES 
('550e8400-e29b-41d4-a716-446655440001', 'Dr. Alex Smith', 'Downtown Medical Center, 123 Main St', 'doctor', '{
    "monday": {"start": "09:00", "end": "17:00"},
    "tuesday": {"start": "09:00", "end": "17:00"},
    "wednesday": {"start": "09:00", "end": "17:00"},
    "thursday": {"start": "09:00", "end": "17:00"},
    "friday": {"start": "09:00", "end": "17:00"}
}'),
('550e8400-e29b-41d4-a716-446655440002', 'Dr. Maria Garcia', 'City Health Clinic, 456 Oak Ave', 'doctor', '{
    "monday": {"start": "10:00", "end": "18:00"},
    "tuesday": {"start": "10:00", "end": "18:00"},
    "wednesday": {"start": "10:00", "end": "18:00"},
    "thursday": {"start": "10:00", "end": "18:00"},
    "friday": {"start": "10:00", "end": "18:00"}
}'),
('550e8400-e29b-41d4-a716-446655440003', 'Dr. Sarah Jenkins', 'Smile Dental, 789 Pine Rd', 'dentist', '{
    "monday": {"start": "08:00", "end": "16:00"},
    "tuesday": {"start": "08:00", "end": "16:00"},
    "wednesday": {"start": "08:00", "end": "16:00"},
    "thursday": {"start": "08:00", "end": "16:00"}
}')
ON CONFLICT (id) DO NOTHING;

-- 6. Create User Credits Table
CREATE TABLE IF NOT EXISTS user_credits (
    user_id TEXT PRIMARY KEY,
    credits INTEGER DEFAULT 10 NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed initial test user with 10 credits
INSERT INTO user_credits (user_id, credits)
VALUES ('550e8400-e29b-41d4-a716-446655440001', 10)
ON CONFLICT (user_id) DO NOTHING;

