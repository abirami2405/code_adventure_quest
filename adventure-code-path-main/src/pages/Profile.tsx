import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Trophy, Target, Zap } from "lucide-react";
import heroAvatar from "@/assets/hero-avatar.png";

const Profile = () => {
  const [profile, setProfile] = useState<any>(null);
  const [achievements, setAchievements] = useState<any[]>([]);
  const [completedMissions, setCompletedMissions] = useState(0);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    checkAuthAndFetchProfile();
  }, []);

  const checkAuthAndFetchProfile = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate("/auth");
      return;
    }

    // Fetch profile
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", session.user.id)
      .single();

    setProfile(profileData);

    // Fetch completed missions count
    const { data: progress } = await supabase
      .from("user_progress")
      .select("*")
      .eq("user_id", session.user.id)
      .eq("completed", true);

    setCompletedMissions(progress?.length || 0);

    // Fetch user achievements
    const { data: userAchievements } = await supabase
      .from("user_achievements")
      .select(`
        *,
        achievements (*)
      `)
      .eq("user_id", session.user.id);

    setAchievements(userAchievements || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-muted-foreground">Loading profile...</p>
        </div>
      </div>
    );
  }

  const xpToNextLevel = Math.ceil((profile?.xp || 0) / 100) * 100;
  const xpProgress = ((profile?.xp || 0) % 100);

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
            Back to Dashboard
          </Button>
          <h1 className="text-xl font-bold">Hero Profile</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Profile Header */}
        <Card className="mb-8 border-2 border-primary/30 overflow-hidden">
          <div className="bg-gradient-to-r from-primary/20 to-secondary/20 p-8">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <img 
                src={heroAvatar} 
                alt={profile?.username} 
                className="w-32 h-32 rounded-full border-4 border-primary glow-primary"
              />
              <div className="text-center md:text-left flex-1">
                <h2 className="text-4xl font-bold mb-2">{profile?.username}</h2>
                <p className="text-muted-foreground mb-4">Coding Adventurer</p>
                <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                  <Badge variant="secondary" className="text-lg px-4 py-1">
                    <Trophy className="h-4 w-4 mr-2" />
                    {profile?.xp} XP
                  </Badge>
                  <Badge variant="outline" className="text-lg px-4 py-1">
                    <Target className="h-4 w-4 mr-2" />
                    {completedMissions} Missions
                  </Badge>
                  <Badge variant="outline" className="text-lg px-4 py-1">
                    <Zap className="h-4 w-4 mr-2" />
                    {achievements.length} Powers
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* XP Progress */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Experience Points
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Current Level</span>
                <span className="font-medium">
                  {profile?.xp} / {xpToNextLevel} XP
                </span>
              </div>
              <Progress value={xpProgress} className="h-3" />
              <p className="text-sm text-muted-foreground">
                {xpToNextLevel - (profile?.xp || 0)} XP until next milestone
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Achievements */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-primary" />
              Unlocked Powers
            </CardTitle>
          </CardHeader>
          <CardContent>
            {achievements.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Trophy className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No powers unlocked yet!</p>
                <p className="text-sm mt-2">Complete missions to earn achievements</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {achievements.map((achievement: any) => (
                  <Card 
                    key={achievement.id}
                    className="p-4 text-center border-2 border-primary/20 hover:border-primary/50 transition-all"
                  >
                    <div className="text-4xl mb-2">{achievement.achievements.icon}</div>
                    <h3 className="font-semibold text-sm mb-1">
                      {achievement.achievements.name}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {achievement.achievements.description}
                    </p>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default Profile;