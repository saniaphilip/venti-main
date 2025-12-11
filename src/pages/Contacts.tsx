import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PersonaQuiz } from "@/components/PersonaQuiz";
import { UserPersonalitySetup } from "@/components/UserPersonalitySetup";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Plus, MessageCircle, LogOut, User, Settings, Sparkles } from "lucide-react";
import { Session } from "@supabase/supabase-js";

interface Contact {
  id: string;
  name: string;
  personality_traits: string;
  avatar_url: string | null;
  created_at: string;
}

const Contacts = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isUserPersonalityDialogOpen, setIsUserPersonalityDialogOpen] = useState(false);
  const [newContact, setNewContact] = useState({ name: "", personality_traits: "" });
  const [userPersonality, setUserPersonality] = useState<string[]>([]);
  const [showPersonaQuiz, setShowPersonaQuiz] = useState(false);
  const [quizContactName, setQuizContactName] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        if (!session) {
          navigate("/auth");
        }
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (!session) {
        navigate("/auth");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (session) {
      fetchContacts();
    }
  }, [session]);

  const fetchContacts = async () => {
    try {
      const { data, error } = await supabase
        .from("contacts")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setContacts(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const startPersonaQuiz = () => {
    if (!newContact.name.trim()) {
      toast({
        title: "Error",
        description: "Please enter a contact name first",
        variant: "destructive",
      });
      return;
    }
    setQuizContactName(newContact.name);
    setShowPersonaQuiz(true);
    setIsDialogOpen(false);
  };

  const handlePersonaQuizComplete = async (personalityTraits: string[], avatarUrl?: string) => {
    try {
      const { error } = await supabase.from("contacts").insert([
        {
          name: quizContactName,
          personality_traits: personalityTraits.join(", "),
          avatar_url: avatarUrl,
          user_id: session?.user.id,
        },
      ]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Contact created with personality!",
      });

      setNewContact({ name: "", personality_traits: "" });
      setShowPersonaQuiz(false);
      setQuizContactName("");
      fetchContacts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleUserPersonalityComplete = (personalityWords: string[]) => {
    setUserPersonality(personalityWords);
    setIsUserPersonalityDialogOpen(false);
    toast({
      title: "Personality Set!",
      description: `Your personality: ${personalityWords.join(", ")}`,
    });
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary to-secondary p-4 text-primary-foreground shadow-lg">
        <div className="container max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">VENTI</h1>
            {userPersonality.length > 0 && (
              <div className="flex items-center gap-1 text-xs bg-white/20 px-2 py-1 rounded-full">
                <Sparkles className="h-3 w-3" />
                <span>{userPersonality.join(", ")}</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsUserPersonalityDialogOpen(true)}
              className="text-primary-foreground hover:bg-white/20"
              title="Set your personality"
            >
              <Settings className="h-5 w-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleSignOut}
              className="text-primary-foreground hover:bg-white/20"
            >
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container max-w-2xl mx-auto p-4 space-y-4">
        {/* New Contact Button */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="w-full bg-gradient-to-r from-primary to-secondary hover:opacity-90">
              <Plus className="mr-2 h-5 w-5" />
              Create New Contact
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border max-w-md">
            <DialogHeader>
              <DialogTitle>Create Fake Contact</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                placeholder="Name (e.g., Annoying Boss)"
                value={newContact.name}
                onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                className="bg-input border-border"
              />
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-3">
                  Choose how to set up their personality:
                </p>
                <div className="space-y-2">
                  <Button 
                    onClick={startPersonaQuiz} 
                    className="w-full bg-gradient-to-r from-primary to-secondary"
                  >
                    <Sparkles className="mr-2 h-4 w-4" />
                    Take "Would They Rather" Quiz
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsDialogOpen(false)}
                    className="w-full"
                  >
                    Manual Entry (Coming Soon)
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* User Personality Dialog */}
        <Dialog open={isUserPersonalityDialogOpen} onOpenChange={setIsUserPersonalityDialogOpen}>
          <DialogContent className="bg-card border-border max-w-2xl max-h-[80vh] overflow-y-auto">
            <UserPersonalitySetup
              onComplete={handleUserPersonalityComplete}
              onSkip={() => setIsUserPersonalityDialogOpen(false)}
            />
          </DialogContent>
        </Dialog>

        {/* Persona Quiz Dialog */}
        <Dialog open={showPersonaQuiz} onOpenChange={setShowPersonaQuiz}>
          <DialogContent className="bg-card border-border max-w-2xl max-h-[80vh] overflow-y-auto">
            <PersonaQuiz
              contactName={quizContactName}
              onComplete={handlePersonaQuizComplete}
              onBack={() => {
                setShowPersonaQuiz(false);
                setIsDialogOpen(true);
              }}
            />
          </DialogContent>
        </Dialog>

        {/* Contacts List */}
        {contacts.length === 0 ? (
          <Card className="p-12 text-center bg-card border-border">
            <MessageCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No contacts yet. Create one to start ranting!</p>
          </Card>
        ) : (
          <div className="space-y-2">
            {contacts.map((contact) => (
              <Card
                key={contact.id}
                className="p-4 bg-card border-border hover:shadow-[var(--shadow-glow)] transition-all cursor-pointer"
                onClick={() => navigate(`/chat/${contact.id}`)}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center overflow-hidden">
                    {contact.avatar_url ? (
                      <img 
                        src={contact.avatar_url} 
                        alt={contact.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="h-6 w-6 text-primary-foreground" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground">{contact.name}</h3>
                    <p className="text-sm text-muted-foreground truncate">
                      {contact.personality_traits}
                    </p>
                  </div>
                  <MessageCircle className="h-5 w-5 text-muted-foreground" />
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Contacts;
