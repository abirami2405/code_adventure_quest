import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Lightbulb, Sparkles, Code, Play } from "lucide-react";

const Mission = () => {
  const [searchParams] = useSearchParams();
  const [missions, setMissions] = useState<any[]>([]);
  const [currentMissionIndex, setCurrentMissionIndex] = useState(0);
  const [userCode, setUserCode] = useState("");
  const [userId, setUserId] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  const chapter = searchParams.get("chapter");

  useEffect(() => {
    checkAuthAndFetchMissions();
  }, [chapter]);

  const checkAuthAndFetchMissions = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate("/auth");
      return;
    }

    setUserId(session.user.id);

    // Fetch missions for this chapter
    const { data: missionsData } = await supabase
      .from("missions")
      .select("*")
      .eq("chapter", chapter)
      .order("order_index");

    if (missionsData && missionsData.length > 0) {
      setMissions(missionsData);
      setUserCode(missionsData[0].starter_code || "");
      
      // Find first incomplete mission
      const { data: progress } = await supabase
        .from("user_progress")
        .select("*")
        .eq("user_id", session.user.id)
        .eq("completed", false);

      if (progress && progress.length > 0) {
        const firstIncomplete = missionsData.findIndex(
          (m) => !progress.find((p) => p.mission_id === m.id && p.completed)
        );
        if (firstIncomplete !== -1) {
          setCurrentMissionIndex(firstIncomplete);
          setUserCode(missionsData[firstIncomplete].starter_code || "");
        }
      }
    }

    setLoading(false);
  };

  const validatePythonCode = (code: string, solution: string): boolean => {
    const trimmedCode = code.trim();
    const trimmedSolution = solution.trim();
    
    // Check if code has content
    if (trimmedCode.length < 5) return false;
    
    // Python syntax checks
    const hasPythonStructure = 
      // Check for proper indentation (4 spaces or tabs)
      /^(?:    |\t)/m.test(trimmedCode) ||
      // Check for colons (functions, loops, conditionals)
      /:(?:\s*\n|$)/.test(trimmedCode) ||
      // Simple statements don't need colons
      trimmedCode.split('\n').length === 1;
    
    // Check for NO JavaScript-specific syntax
    const hasNoJSSyntax = 
      !trimmedCode.includes(';') &&
      !trimmedCode.includes('let ') &&
      !trimmedCode.includes('const ') &&
      !trimmedCode.includes('var ') &&
      !trimmedCode.includes('console.log') &&
      !trimmedCode.includes('function ') &&
      !trimmedCode.includes('=>');
    
    // Basic match check with solution
    const normalizedCode = trimmedCode.replace(/\s+/g, ' ');
    const normalizedSolution = trimmedSolution.replace(/\s+/g, ' ');
    const similarityThreshold = 0.6;
    const similarity = normalizedCode.length > 0 
      ? normalizedSolution.split(' ').filter(word => normalizedCode.includes(word)).length / normalizedSolution.split(' ').length
      : 0;
    
    return hasNoJSSyntax && (similarity > similarityThreshold || normalizedCode === normalizedSolution);
  };

  const updateStreakAndAccuracy = async (isCorrect: boolean) => {
    const { data: profile } = await supabase
      .from("profiles")
      .select("current_streak, longest_streak, last_activity_date, total_attempts, correct_attempts")
      .eq("id", userId)
      .single();

    if (profile) {
      const today = new Date().toISOString().split('T')[0];
      const lastActivity = profile.last_activity_date;
      let newStreak = profile.current_streak;

      // Update streak logic
      if (isCorrect) {
        if (lastActivity === today) {
          // Same day, keep streak
        } else if (lastActivity === new Date(Date.now() - 86400000).toISOString().split('T')[0]) {
          // Yesterday, increment streak
          newStreak += 1;
        } else {
          // Break in streak, reset
          newStreak = 1;
        }
      }

      const longestStreak = Math.max(profile.longest_streak, newStreak);
      const totalAttempts = profile.total_attempts + 1;
      const correctAttempts = profile.correct_attempts + (isCorrect ? 1 : 0);

      await supabase
        .from("profiles")
        .update({
          current_streak: newStreak,
          longest_streak: longestStreak,
          last_activity_date: today,
          total_attempts: totalAttempts,
          correct_attempts: correctAttempts,
        })
        .eq("id", userId);
    }
  };

  const handleRunCode = async () => {
    const currentMission = missions[currentMissionIndex];
    
    // Validate Python code only
    const isCorrect = validatePythonCode(userCode, currentMission.solution_code || "");

    if (isCorrect) {
      // Update progress
      const { data: existingProgress } = await supabase
        .from("user_progress")
        .select("*")
        .eq("user_id", userId)
        .eq("mission_id", currentMission.id)
        .maybeSingle();

      if (existingProgress) {
        await supabase
          .from("user_progress")
          .update({ 
            completed: true, 
            completed_at: new Date().toISOString(),
            attempts: existingProgress.attempts + 1 
          })
          .eq("id", existingProgress.id);
      } else {
        await supabase
          .from("user_progress")
          .insert({
            user_id: userId,
            mission_id: currentMission.id,
            completed: true,
            completed_at: new Date().toISOString(),
            attempts: 1,
          });
      }

      // Update XP
      const { data: profile } = await supabase
        .from("profiles")
        .select("xp")
        .eq("id", userId)
        .single();

      if (profile) {
        await supabase
          .from("profiles")
          .update({ xp: profile.xp + currentMission.xp_reward })
          .eq("id", userId);
      }

      // Update streak and accuracy
      await updateStreakAndAccuracy(true);

      toast({
        title: "🎉 Mission Complete!",
        description: `You earned ${currentMission.xp_reward} XP! Keep learning!`,
      });

      // Move to next mission or return to dashboard
      if (currentMissionIndex < missions.length - 1) {
        setTimeout(() => {
          setCurrentMissionIndex(currentMissionIndex + 1);
          setUserCode(missions[currentMissionIndex + 1].starter_code || "");
          setShowHint(false);
        }, 2000);
      } else {
        setTimeout(() => {
          navigate("/");
        }, 2000);
      }
    } else {
      // Update accuracy even on failure
      await updateStreakAndAccuracy(false);

      toast({
        title: "😅 Not quite there yet!",
        description: "Remember: This is Python! Check for proper indentation and Python syntax. Use the hint if needed.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-muted-foreground">Loading mission...</p>
        </div>
      </div>
    );
  }

  if (!missions.length) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-8 text-center">
          <p className="text-xl mb-4">No missions found for this chapter</p>
          <Button onClick={() => navigate("/")}>Return to Dashboard</Button>
        </Card>
      </div>
    );
  }

  const currentMission = missions[currentMissionIndex];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-secondary/10">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Map
          </Button>
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <span className="font-medium">
              Mission {currentMissionIndex + 1} of {missions.length}
            </span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Story Panel */}
          <Card className="p-6 space-y-6 border-2 border-primary/30">
            <div>
              <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
                <span className="text-4xl">📜</span>
                {currentMission.title}
              </h1>
              <p className="text-muted-foreground">{currentMission.description}</p>
            </div>

            <div className="bg-muted/50 rounded-lg p-4 border-l-4 border-primary">
              <p className="text-sm italic">{currentMission.story_text}</p>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold flex items-center gap-2">
                <Code className="h-5 w-5 text-primary" />
                Mission Goal
              </h3>
              <p className="text-sm">{currentMission.description}</p>

              <Button
                variant="outline"
                onClick={() => setShowHint(!showHint)}
                className="w-full gap-2"
              >
                <Lightbulb className="h-4 w-4" />
                {showHint ? "Hide Hint" : "Need a Hint?"}
              </Button>

              {showHint && currentMission.hint && (
                <div className="bg-secondary/20 rounded-lg p-4 border border-secondary">
                  <p className="text-sm">💡 {currentMission.hint}</p>
                </div>
              )}
            </div>
          </Card>

          {/* Code Editor Panel */}
          <Card className="p-6 space-y-4 border-2 border-secondary/30">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold flex items-center gap-2">
                <Code className="h-5 w-5 text-secondary" />
                Code Editor
              </h3>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                <span className="text-sm text-muted-foreground">Ready</span>
              </div>
            </div>

            <Textarea
              value={userCode}
              onChange={(e) => setUserCode(e.target.value)}
              placeholder="Write your code here..."
              className="font-mono min-h-[300px] bg-muted/50 border-2 border-secondary/20 focus:border-secondary"
            />

            <div className="bg-muted/30 rounded-lg p-4 border border-border">
              <h4 className="text-sm font-medium mb-2">Console Output</h4>
              <div className="font-mono text-sm text-muted-foreground">
                {">"} Ready to run your code...
              </div>
            </div>

            <Button
              onClick={handleRunCode}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground glow-primary group text-lg py-6"
            >
              <Play className="h-5 w-5 mr-2 group-hover:scale-110 transition-transform" />
              Run Code
            </Button>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Mission;