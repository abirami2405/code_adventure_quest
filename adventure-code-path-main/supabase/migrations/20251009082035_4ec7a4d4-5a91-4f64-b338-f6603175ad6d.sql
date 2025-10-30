-- Create profiles table for user data
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE,
  avatar_url TEXT DEFAULT 'default-avatar',
  xp INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view all profiles"
  ON public.profiles FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Create missions table
CREATE TABLE public.missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  story_text TEXT NOT NULL,
  difficulty INTEGER NOT NULL DEFAULT 1,
  xp_reward INTEGER NOT NULL DEFAULT 100,
  hint TEXT,
  starter_code TEXT,
  solution_code TEXT,
  order_index INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on missions
ALTER TABLE public.missions ENABLE ROW LEVEL SECURITY;

-- Anyone can view missions
CREATE POLICY "Anyone can view missions"
  ON public.missions FOR SELECT
  USING (true);

-- Create user_progress table
CREATE TABLE public.user_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  mission_id UUID NOT NULL REFERENCES public.missions(id) ON DELETE CASCADE,
  completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, mission_id)
);

-- Enable RLS on user_progress
ALTER TABLE public.user_progress ENABLE ROW LEVEL SECURITY;

-- Users can only view their own progress
CREATE POLICY "Users can view own progress"
  ON public.user_progress FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own progress"
  ON public.user_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own progress"
  ON public.user_progress FOR UPDATE
  USING (auth.uid() = user_id);

-- Create achievements table
CREATE TABLE public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  requirement_type TEXT NOT NULL,
  requirement_value INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on achievements
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

-- Anyone can view achievements
CREATE POLICY "Anyone can view achievements"
  ON public.achievements FOR SELECT
  USING (true);

-- Create user_achievements table
CREATE TABLE public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, achievement_id)
);

-- Enable RLS on user_achievements
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

-- Users can only view their own achievements
CREATE POLICY "Users can view own achievements"
  ON public.user_achievements FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own achievements"
  ON public.user_achievements FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Create trigger function for profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, username)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', 'Hero_' || substr(NEW.id::text, 1, 8))
  );
  RETURN NEW;
END;
$$;

-- Trigger to create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Trigger for profiles updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample missions
INSERT INTO public.missions (chapter, title, description, story_text, difficulty, xp_reward, hint, starter_code, solution_code, order_index) VALUES
('Bug Forest', 'The Missing Semicolon', 'Fix the syntax error to escape the forest', 'Your hero stumbles upon a glowing terminal in the Bug Forest. The ancient code is broken, and the forest''s magic won''t let you pass until it''s fixed!', 1, 100, 'Every JavaScript statement needs to end with a semicolon.', 'console.log("Hello World")', 'console.log("Hello World");', 1),
('Bug Forest', 'Variable Quest', 'Declare a variable to unlock the path', 'A mystical guardian blocks your way. "Declare your name, traveler!" it demands. You must create a variable to proceed.', 1, 150, 'Use let or const to declare a variable.', '// Declare a variable name with your hero name', 'const name = "Syntax Sorcerer";', 2),
('Loop Labyrinth', 'The Infinite Loop', 'Create a loop that counts to 5', 'You''re trapped in the Loop Labyrinth! The only way out is to prove you can control loops. Count from 1 to 5 to break free.', 2, 200, 'Use a for loop with a counter.', '// Write a loop that logs numbers 1 to 5', 'for (let i = 1; i <= 5; i++) {\n  console.log(i);\n}', 3),
('Loop Labyrinth', 'Array Adventure', 'Loop through an array of powers', 'You''ve discovered a chest of magical powers! Loop through them all to claim your rewards.', 2, 250, 'Use forEach or a for loop to iterate through arrays.', 'const powers = ["Speed", "Strength", "Wisdom"];\n// Loop through and log each power', 'const powers = ["Speed", "Strength", "Wisdom"];\npowers.forEach(power => console.log(power));', 4),
('Syntax Castle', 'Function Fortress', 'Write a function to calculate XP', 'The castle gates won''t open until you prove your mastery of functions. Write a function that calculates total XP!', 3, 300, 'Functions use the function keyword or arrow syntax.', '// Write a function calculateXP that takes missions and returns total XP', 'function calculateXP(missions) {\n  return missions * 100;\n}', 5);

-- Insert sample achievements
INSERT INTO public.achievements (name, description, icon, requirement_type, requirement_value) VALUES
('First Steps', 'Complete your first mission', '🎯', 'missions_completed', 1),
('Bug Hunter', 'Complete all Bug Forest missions', '🐛', 'chapter_completed', 1),
('Loop Master', 'Complete all Loop Labyrinth missions', '🔄', 'chapter_completed', 2),
('Syntax Sorcerer', 'Complete all Syntax Castle missions', '🏰', 'chapter_completed', 3),
('XP Collector', 'Reach 500 XP', '⭐', 'xp_reached', 500),
('Code Warrior', 'Complete 10 missions', '⚔️', 'missions_completed', 10);