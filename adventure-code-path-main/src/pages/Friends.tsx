import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, UserPlus, Check, X, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface FriendRequest {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: string;
  created_at: string;
  sender?: {
    username: string;
    xp: number;
    avatar_url: string;
  };
  receiver?: {
    username: string;
    xp: number;
    avatar_url: string;
  };
}

interface Friend {
  id: string;
  username: string;
  xp: number;
  current_streak: number;
  total_attempts: number;
  correct_attempts: number;
  avatar_url: string;
}

const Friends = () => {
  const [userId, setUserId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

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
    await fetchFriendRequests(session.user.id);
    await fetchFriends(session.user.id);
    setLoading(false);
  };

  const fetchFriendRequests = async (uid: string) => {
    const { data } = await supabase
      .from("friend_requests")
      .select(`
        *,
        sender:profiles!friend_requests_sender_id_fkey(username, xp, avatar_url),
        receiver:profiles!friend_requests_receiver_id_fkey(username, xp, avatar_url)
      `)
      .or(`sender_id.eq.${uid},receiver_id.eq.${uid}`)
      .eq("status", "pending");

    if (data) {
      setFriendRequests(data as any);
    }
  };

  const fetchFriends = async (uid: string) => {
    const { data } = await supabase
      .from("friendships")
      .select(`
        *,
        user:profiles!friendships_user_id_fkey(id, username, xp, current_streak, total_attempts, correct_attempts, avatar_url),
        friend:profiles!friendships_friend_id_fkey(id, username, xp, current_streak, total_attempts, correct_attempts, avatar_url)
      `)
      .or(`user_id.eq.${uid},friend_id.eq.${uid}`);

    if (data) {
      const friendsList = data.map((f: any) => {
        const friendData = f.user_id === uid ? f.friend : f.user;
        return friendData;
      });
      setFriends(friendsList);
    }
  };

  const sendFriendRequest = async () => {
    if (!searchQuery.trim()) return;

    // Search by username or email
    const { data: targetUser } = await supabase
      .from("profiles")
      .select("id")
      .or(`username.ilike.%${searchQuery}%`)
      .limit(1)
      .maybeSingle();

    if (!targetUser) {
      toast({
        title: "User not found",
        description: "No user found with that username.",
        variant: "destructive",
      });
      return;
    }

    if (targetUser.id === userId) {
      toast({
        title: "Cannot add yourself",
        description: "You cannot send a friend request to yourself.",
        variant: "destructive",
      });
      return;
    }

    const { error } = await supabase
      .from("friend_requests")
      .insert({
        sender_id: userId,
        receiver_id: targetUser.id,
      });

    if (error) {
      if (error.code === "23505") {
        toast({
          title: "Request already sent",
          description: "You've already sent a request to this user.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to send friend request.",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Friend request sent!",
        description: "Your request has been sent.",
      });
      setSearchQuery("");
      await fetchFriendRequests(userId);
    }
  };

  const handleFriendRequest = async (requestId: string, action: "accepted" | "rejected") => {
    const { error } = await supabase
      .from("friend_requests")
      .update({ status: action })
      .eq("id", requestId);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to update request.",
        variant: "destructive",
      });
    } else {
      toast({
        title: action === "accepted" ? "Friend added!" : "Request declined",
        description: action === "accepted" ? "You are now friends!" : "Request has been declined.",
      });
      await fetchFriendRequests(userId);
      await fetchFriends(userId);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="text-muted-foreground">Loading...</p>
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
            <Users className="h-5 w-5 text-primary" />
            <span className="font-medium">Friends</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-bold mb-4">Add Friend</h2>
          <div className="flex gap-2">
            <Input
              placeholder="Search by username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendFriendRequest()}
            />
            <Button onClick={sendFriendRequest} className="gap-2">
              <UserPlus className="h-4 w-4" />
              Add
            </Button>
          </div>
        </Card>

        <Tabs defaultValue="friends" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="friends">
              My Friends ({friends.length})
            </TabsTrigger>
            <TabsTrigger value="requests">
              Requests ({friendRequests.filter(r => r.receiver_id === userId).length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="friends" className="space-y-4">
            {friends.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">No friends yet. Start adding some!</p>
              </Card>
            ) : (
              friends.map((friend) => {
                const accuracy = friend.total_attempts > 0 
                  ? Math.round((friend.correct_attempts / friend.total_attempts) * 100)
                  : 0;
                
                return (
                  <Card key={friend.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-2xl">
                          {friend.avatar_url === 'default-avatar' ? '👤' : friend.avatar_url}
                        </div>
                        <div>
                          <h3 className="font-semibold">{friend.username}</h3>
                          <div className="flex gap-4 text-sm text-muted-foreground mt-1">
                            <span>XP: {friend.xp}</span>
                            <span>🔥 {friend.current_streak} day streak</span>
                            <span>✅ {accuracy}% accuracy</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </TabsContent>

          <TabsContent value="requests" className="space-y-4">
            {friendRequests.filter(r => r.receiver_id === userId).length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-muted-foreground">No pending requests</p>
              </Card>
            ) : (
              friendRequests
                .filter(r => r.receiver_id === userId)
                .map((request) => (
                  <Card key={request.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-2xl">
                          {request.sender?.avatar_url === 'default-avatar' ? '👤' : request.sender?.avatar_url}
                        </div>
                        <div>
                          <h3 className="font-semibold">{request.sender?.username}</h3>
                          <p className="text-sm text-muted-foreground">XP: {request.sender?.xp}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleFriendRequest(request.id, "accepted")}
                          className="gap-1"
                        >
                          <Check className="h-4 w-4" />
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleFriendRequest(request.id, "rejected")}
                          className="gap-1"
                        >
                          <X className="h-4 w-4" />
                          Decline
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
            )}

            {friendRequests.filter(r => r.sender_id === userId).length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-medium mb-2">Sent Requests</h3>
                {friendRequests
                  .filter(r => r.sender_id === userId)
                  .map((request) => (
                    <Card key={request.id} className="p-4 mb-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-xl">
                            {request.receiver?.avatar_url === 'default-avatar' ? '👤' : request.receiver?.avatar_url}
                          </div>
                          <div>
                            <h3 className="font-medium">{request.receiver?.username}</h3>
                            <p className="text-xs text-muted-foreground">XP: {request.receiver?.xp}</p>
                          </div>
                        </div>
                        <Badge variant="secondary">Pending</Badge>
                      </div>
                    </Card>
                  ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Friends;