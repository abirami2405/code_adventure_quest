import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Trophy, Medal, Award } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface LeaderboardEntry {
  id: string;
  username: string;
  xp: number;
  current_streak: number;
  total_attempts: number;
  correct_attempts: number;
  avatar_url: string;
}

const Leaderboard = () => {
  const [userId, setUserId] = useState("");
  const [globalLeaderboard, setGlobalLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [friendsLeaderboard, setFriendsLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    checkAuthAndFetch();
  }, []);

  const checkAuthAndFetch = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate("/auth");
      return;
    }

    setUserId(session.user.id);
    await fetchLeaderboards(session.user.id);
    setLoading(false);
  };

  const fetchLeaderboards = async (uid: string) => {
    // Fetch global leaderboard
    const { data: globalData } = await supabase
      .from("profiles")
      .select("id, username, xp, current_streak, total_attempts, correct_attempts, avatar_url")
      .order("xp", { ascending: false })
      .limit(100);

    if (globalData) {
      setGlobalLeaderboard(globalData);
    }

    // Fetch friends for friends leaderboard
    const { data: friendships } = await supabase
      .from("friendships")
      .select(`
        *,
        user:profiles!friendships_user_id_fkey(id, username, xp, current_streak, total_attempts, correct_attempts, avatar_url),
        friend:profiles!friendships_friend_id_fkey(id, username, xp, current_streak, total_attempts, correct_attempts, avatar_url)
      `)
      .or(`user_id.eq.${uid},friend_id.eq.${uid}`);

    if (friendships) {
      const friendsList = friendships.map((f: any) => {
        return f.user_id === uid ? f.friend : f.user;
      });
      
      // Add current user
      const { data: currentUser } = await supabase
        .from("profiles")
        .select("id, username, xp, current_streak, total_attempts, correct_attempts, avatar_url")
        .eq("id", uid)
        .single();

      if (currentUser) {
        friendsList.push(currentUser);
      }

      // Sort by XP
      friendsList.sort((a: any, b: any) => b.xp - a.xp);
      setFriendsLeaderboard(friendsList);
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="h-6 w-6 text-yellow-500" />;
    if (rank === 2) return <Medal className="h-6 w-6 text-gray-400" />;
    if (rank === 3) return <Award className="h-6 w-6 text-orange-600" />;
    return <span className="text-lg font-bold text-muted-foreground">#{rank}</span>;
  };

  const renderLeaderboard = (data: LeaderboardEntry[], title: string) => (
    <div className="space-y-2">
      {data.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">
            {title === "Friends" ? "Add friends to see their rankings!" : "No data available"}
          </p>
        </Card>
      ) : (
        data.map((entry, index) => {
          const accuracy = entry.total_attempts > 0 
            ? Math.round((entry.correct_attempts / entry.total_attempts) * 100)
            : 0;
          const rank = index + 1;
          const isCurrentUser = entry.id === userId;

          return (
            <Card 
              key={entry.id} 
              className={`p-4 transition-all ${
                isCurrentUser ? "border-2 border-primary bg-primary/5" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center w-12">
                    {getRankIcon(rank)}
                  </div>
                  <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-2xl">
                    {entry.avatar_url === 'default-avatar' ? '👤' : entry.avatar_url}
                  </div>
                  <div>
                    <h3 className="font-semibold flex items-center gap-2">
                      {entry.username}
                      {isCurrentUser && (
                        <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">
                          You
                        </span>
                      )}
                    </h3>
                    <div className="flex gap-4 text-sm text-muted-foreground mt-1">
                      <span className="font-medium">✨ {entry.xp} XP</span>
                      <span>🔥 {entry.current_streak} streak</span>
                      <span>✅ {accuracy}% accuracy</span>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          );
        })
      )}
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-muted-foreground">Loading leaderboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-secondary/10">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" />
            <span className="font-medium">Leaderboard</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Tabs defaultValue="global" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="global">Global Rankings</TabsTrigger>
            <TabsTrigger value="friends">Friends Rankings</TabsTrigger>
          </TabsList>

          <TabsContent value="global">
            {renderLeaderboard(globalLeaderboard, "Global")}
          </TabsContent>

          <TabsContent value="friends">
            {renderLeaderboard(friendsLeaderboard, "Friends")}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Leaderboard;