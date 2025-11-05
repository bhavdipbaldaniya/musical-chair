import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Music, LogOut, Trophy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [userEmail, setUserEmail] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        navigate("/auth");
      } else {
        setUserEmail(session.user.email || "");
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        navigate("/auth");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast({
      title: "Logged out",
      description: "See you next time!",
    });
    navigate("/auth");
  };

  const games = [
    {
      id: "musical-chairs",
      title: "Musical Chairs",
      description: "5 players compete for 3 chairs! Winners earn 6 RS, others get 5 RS.",
      icon: Music,
      path: "/game/musical-chairs",
    },
  ];

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-5xl font-bold bg-gradient-primary bg-clip-text text-transparent">
              Game Lobby
            </h1>
            <p className="text-muted-foreground mt-2">Welcome, {userEmail}</p>
          </div>
          <Button
            onClick={handleLogout}
            variant="outline"
            className="border-destructive/50 hover:bg-destructive/10"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {games.map((game) => (
            <Card
              key={game.id}
              className="group cursor-pointer transition-all hover:scale-105 hover:shadow-[var(--glow-primary)] border-2 border-primary/30 bg-card/90 backdrop-blur-sm"
              onClick={() => navigate(game.path)}
            >
              <CardHeader>
                <div className="w-16 h-16 rounded-full bg-gradient-primary flex items-center justify-center mb-4 group-hover:animate-float">
                  <game.icon className="w-8 h-8 text-primary-foreground" />
                </div>
                <CardTitle className="text-2xl flex items-center gap-2">
                  {game.title}
                  <Trophy className="w-5 h-5 text-secondary" />
                </CardTitle>
                <CardDescription className="text-base">{game.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full bg-gradient-accent hover:opacity-90 transition-all">
                  Play Now
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
