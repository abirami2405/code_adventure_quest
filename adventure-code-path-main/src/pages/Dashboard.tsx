import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Lock, Play, Trophy, LogOut, User } from "lucide-react";
import worldMapHero from "@/assets/world-map-hero.png";
import heroAvatar from "@/assets/hero-avatar.png";

type Chapter = {
  name: string;
  missions: any[];
  completedCount: number;
};

const Dashboard = () => {
  const [profile, setProfile] = useState<any>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate("/auth");
      return;
    }

    fetchData(session.user.id);
  };

  const fetchData = async (userId: string) => {
    try {
      // Fetch profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      setProfile(profileData);

      // Fetch missions and progress
      const { data: missions } = await supabase
        .from("missions")
        .select("*")
        .order("order_index");

      const { data: progress } = await supabase
        .from("user_progress")
        .select("*")
        .eq("user_id", userId);

      // Group by chapter
      const chapterMap: { [key: string]: Chapter } = {};
      missions?.forEach((mission) => {
        if (!chapterMap[mission.chapter]) {
          chapterMap[mission.chapter] = {
            name: mission.chapter,
            missions: [],
            completedCount: 0,
          };
        }
        chapterMap[mission.chapter].missions.push(mission);
        
        const missionProgress = progress?.find((p) => p.mission_id === mission.id);
        if (missionProgress?.completed) {
          chapterMap[mission.chapter].completedCount++;
        }
      });

      setChapters(Object.values(chapterMap));
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({
      title: "Logged out",
      description: "See you on your next adventure!",
    });
    navigate("/auth");
  };

  const getChapterIcon = (chapterName: string) => {
    if (chapterName.includes("Forest")) return "🌲";
    if (chapterName.includes("Labyrinth")) return "🔄";
    if (chapterName.includes("Castle")) return "🏰";
    return "⚔️";
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-muted-foreground">Loading your adventure...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-secondary/10">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-6 w-6 text-primary" />
            <h1 className="text-xl font-bold">Python Academy</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/friends")}
              className="gap-2"
            >
              <User className="h-4 w-4" />
              Friends
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/leaderboard")}
              className="gap-2"
            >
              <Trophy className="h-4 w-4" />
              Leaderboard
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/profile")}
            >
              <User className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
         </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <img 
          src={worldMapHero} 
          alt="Code Adventure World" 
          className="w-full h-64 object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center space-y-4 p-4">
            <div className="flex items-center justify-center gap-4">
              <img 
                src={heroAvatar} 
                alt={profile?.username} 
                className="w-20 h-20 rounded-full border-4 border-primary glow-primary"
              />
              <div className="text-left">
                <h2 className="text-3xl font-bold text-foreground">{profile?.username}</h2>
                <div className="flex items-center gap-2 mt-2">
                  <Trophy className="h-5 w-5 text-primary" />
                  <span className="text-xl font-semibold text-primary">{profile?.xp} XP</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Chapters */}
      <main className="container mx-auto px-4 py-12">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Your Journey</h2>
          <p className="text-muted-foreground">Choose your next adventure and unlock new powers!</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {chapters.map((chapter, index) => {
            const progress = (chapter.completedCount / chapter.missions.length) * 100;
            const isUnlocked = index === 0 || chapters[index - 1].completedCount === chapters[index - 1].missions.length;

            return (
              <Card 
                key={chapter.name}
                className={`overflow-hidden transition-all hover:shadow-2xl ${
                  isUnlocked 
                    ? "border-2 border-primary/50 hover:border-primary cursor-pointer" 
                    : "opacity-60 cursor-not-allowed"
                }`}
                onClick={() => isUnlocked && navigate(`/mission?chapter=${encodeURIComponent(chapter.name)}`)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-2xl flex items-center gap-2">
                        <span className="text-3xl">{getChapterIcon(chapter.name)}</span>
                        {chapter.name}
                      </CardTitle>
                      <CardDescription className="mt-2">
                        {chapter.missions.length} missions to master
                      </CardDescription>
                    </div>
                    {!isUnlocked && (
                      <Lock className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium">
                        {chapter.completedCount}/{chapter.missions.length}
                      </span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                  
                  {isUnlocked ? (
                    <Button 
                      className="w-full bg-primary hover:bg-primary/90 text-primary-foreground group"
                      onClick={() => navigate(`/mission?chapter=${encodeURIComponent(chapter.name)}`)}
                    >
                      <Play className="h-4 w-4 mr-2 group-hover:translate-x-1 transition-transform" />
                      {progress === 100 ? "Review Missions" : "Start Mission"}
                    </Button>
                  ) : (
                    <Button 
                      className="w-full" 
                      variant="outline" 
                      disabled
                    >
                      <Lock className="h-4 w-4 mr-2" />
                      Locked
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;