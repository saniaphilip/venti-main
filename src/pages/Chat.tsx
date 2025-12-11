import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ArrowLeft, Send, User, MoreVertical, Flame, AlertTriangle, Image, Clock, Check, CheckCheck } from "lucide-react";
import { Session } from "@supabase/supabase-js";

interface Contact {
  id: string;
  name: string;
  personality_traits: string;
  avatar_url?: string | null;
}

interface Message {
  id: string;
  content: string;
  is_user: boolean;
  created_at: string;
  read?: boolean;
}

type SpecialMode = 'normal' | 'roast' | 'worst_case' | 'meme';

const Chat = () => {
  const { contactId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const [session, setSession] = useState<Session | null>(null);
  const [contact, setContact] = useState<Contact | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [specialMode, setSpecialMode] = useState<SpecialMode>('normal');
  const [isTyping, setIsTyping] = useState(false);
  const [userPersonality, setUserPersonality] = useState<string[]>([]);
  const [memeCaption, setMemeCaption] = useState<string>("");


  const [uploading, setUploading] = useState(false);

const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
  const file = event.target.files?.[0];
  if (!file || !contact) return;

  try {
    setUploading(true);

    // Generate a unique filename
    const fileExt = file.name.split('.').pop();
    const fileName = `${contact.id}-${Date.now()}.${fileExt}`;
    const filePath = fileName;

    // Upload to Supabase storage
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true });

    if (uploadError) throw uploadError;

    // Get public URL
    const { data } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    const publicUrl = data.publicUrl;


    // Update contact in Supabase
    const { error: updateError } = await supabase
      .from('contacts')
      .update({ avatar_url: publicUrl })
      .eq('id', contact.id);

    if (updateError) throw updateError;

    // Update local state
    setContact({ ...contact, avatar_url: publicUrl });

  } catch (error: any) {
    toast({
      title: "Error",
      description: error.message,
      variant: "destructive",
    });
  } finally {
    setUploading(false);
  }
};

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
    if (session && contactId) {
      fetchContact();
      fetchMessages();
      subscribeToMessages();
      fetchUserPersonality();
    }
  }, [session, contactId]);

  const fetchUserPersonality = async () => {
    // For now, we'll use a default personality. In a real app, this would be stored in the database
    setUserPersonality(['sarcastic', 'dramatic', 'chill']);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchContact = async () => {
    const { data, error } = await supabase
      .from("contacts")
      .select("*")
      .eq("id", contactId)
      .single();

    if (error) {
      toast({
        title: "Error",
        description: "Contact not found",
        variant: "destructive",
      });
      navigate("/");
      return;
    }

    setContact(data);
  };

  const fetchMessages = async () => {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("contact_id", contactId)
      .order("created_at", { ascending: true });

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    setMessages(data || []);
  };

  const subscribeToMessages = () => {
    const channel = supabase
      .channel('messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `contact_id=eq.${contactId}`
        },
        (payload) => {
          setMessages(prev => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  useEffect(() => {
    if (!contactId) return;
  
    const refreshMessages = async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("contact_id", contactId)
        .order("created_at", { ascending: true });
  
      if (!error) setMessages(data || []);
    };
  
    // Subscribe to changes in messages OR tokens table
    const channel = supabase
      .channel('chat-refresh')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `contact_id=eq.${contactId}` },
        () => refreshMessages()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tokens' }, // adjust table name if needed
        () => refreshMessages()
      )
      .subscribe();
  
    return () => {
      supabase.removeChannel(channel);
    };
  }, [contactId]);
  const sendMessage = async () => {
    if (!newMessage.trim() || loading) return;

    const userMessage = newMessage.trim();
    setNewMessage("");
    setLoading(true);
    setIsTyping(true);

    // Add user message to UI immediately
    const tempUserMessage: Message = {
      id: `temp-${Date.now()}`,
      content: userMessage,
      is_user: true,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, tempUserMessage]);

    try {
      // Insert user message to database
      const { error: insertError } = await supabase.from("messages").insert([
        {
          contact_id: contactId,
          content: userMessage,
          is_user: true,
        },
      ]);

      if (insertError) throw insertError;

      // Simulate shorter typing delay
      await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));

      // Get AI response with special mode
      const intensity = specialMode === 'roast' ? 'savage' : 
                       specialMode === 'worst_case' ? 'dramatic' : 
                       specialMode === 'meme' ? 'rude' : 'ironic';
      
      const { data, error: functionError } = await supabase.functions.invoke('generate-roast', {
        body: {
          vent: userMessage,
          persona: contact?.personality_traits || "sarcastic",
          intensity: intensity,
          userPersonality: userPersonality.join(", "),
          specialMode: specialMode
        }
      });
      
      if (functionError) throw functionError;

      // Insert AI responses
      if (data.messages && Array.isArray(data.messages)) {
        for (const msg of data.messages) {
          await supabase.from("messages").insert([
            {
              contact_id: contactId,
              content: msg,
              is_user: false,
            },
          ]);
        }
      }

      // Handle meme caption for meme mode
      if (specialMode === 'meme' && data.memeCaption) {
        setMemeCaption(data.memeCaption);
        // Clear meme caption after 5 seconds
        setTimeout(() => setMemeCaption(""), 5000);
      }

      // Reset special mode after use
      if (specialMode !== 'normal') {
        setTimeout(() => setSpecialMode('normal'), 2000);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      await fetchMessages(); // Refresh the chat after sending

      setLoading(false);
      setIsTyping(false);
    }
  };

  if (!contact) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col relative">
      {/* Background image */}
      <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center overflow-hidden relative cursor-pointer">
  <label htmlFor="avatar-upload" className="absolute inset-0 flex items-center justify-center">
    {contact.avatar_url ? (
      <img 
        src={contact.avatar_url} 
        alt={contact.name} 
        className="w-full h-full object-cover"
      />
    ) : (
      <User className="h-6 w-6" />
    )}
    {uploading && (
      <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white text-xs">
        Uploading...
      </div>
    )}
  </label>
  <input 
    type="file" 
    id="avatar-upload" 
    accept="image/*" 
    className="hidden" 
    onChange={handleAvatarChange} 
  />
</div>

      
      {/* Background overlay for better text readability */}
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm"></div>
      
      {/* Content */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary to-secondary p-4 text-primary-foreground shadow-lg">
        <div className="container max-w-2xl mx-auto flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            className="text-primary-foreground hover:bg-white/20"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center overflow-hidden">
            {contact.avatar_url ? (
              <img 
                src={contact.avatar_url} 
                alt={contact.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="h-6 w-6" />
            )}
          </div>
          <div className="flex-1">
            <h2 className="font-semibold">{contact.name}</h2>
            <p className="text-xs text-primary-foreground/80">{contact.personality_traits}</p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-primary-foreground hover:bg-white/20"
                >
                  <MoreVertical className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-card border-border">
                <DropdownMenuItem onClick={() => setSpecialMode('roast')}>
                  <Flame className="mr-2 h-4 w-4" />
                  Roast Mode
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSpecialMode('worst_case')}>
                  <AlertTriangle className="mr-2 h-4 w-4" />
                  Worst Case Scenario
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSpecialMode('meme')}>
                  <Image className="mr-2 h-4 w-4" />
                  Meme Generator
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Special Mode Indicator */}
      {specialMode !== 'normal' && (
        <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white p-2 text-center text-sm font-medium">
          {specialMode === 'roast' && <><Flame className="inline h-4 w-4 mr-1" /> ROAST MODE ACTIVATED 🔥</>}
          {specialMode === 'worst_case' && <><AlertTriangle className="inline h-4 w-4 mr-1" /> WORST CASE SCENARIO MODE ⚠️</>}
          {specialMode === 'meme' && <><Image className="inline h-4 w-4 mr-1" /> MEME GENERATOR MODE 📸</>}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 bg-muted/20">
        <div className="container max-w-2xl mx-auto space-y-3">
          {messages.length === 0 ? (
            <div className="text-center text-muted-foreground py-12">
              <div className="space-y-2">
                <p className="text-lg font-medium">Start venting! 🔥</p>
                <p className="text-sm">They'll respond with their unique personality.</p>
                <p className="text-xs text-muted-foreground/70">
                  Use the menu above for special modes!
                </p>
              </div>
            </div>
          ) : (
            messages.map((message, index) => {
              const isUser = message.is_user;
              const showTimestamp = index === 0 || 
                new Date(message.created_at).getTime() - new Date(messages[index - 1].created_at).getTime() > 300000; // 5 minutes
              
              return (
                <div key={message.id} className="space-y-1">
                  {showTimestamp && (
                    <div className="text-center">
                      <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
                        {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  )}
                  <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[75%] ${isUser ? "order-2" : "order-1"}`}>
                      <div
                        className={`rounded-2xl px-4 py-3 ${
                          isUser
                            ? "bg-gradient-to-r from-primary to-secondary text-primary-foreground rounded-br-md"
                            : "bg-card text-foreground border border-border rounded-bl-md"
                        }`}
                      >
                        <p className="text-sm leading-relaxed">{message.content}</p>
                      </div>
                      <div className={`flex items-center gap-1 mt-1 ${isUser ? "justify-end" : "justify-start"}`}>
                        <span className="text-xs text-muted-foreground">
                          {new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {isUser && (
                          <div className="flex items-center">
                            {message.read ? (
                              <CheckCheck className="h-3 w-3 text-primary" />
                            ) : (
                              <Check className="h-3 w-3 text-muted-foreground" />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          
          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-card text-foreground border border-border rounded-2xl rounded-bl-md px-4 py-3">
                <div className="flex items-center gap-1">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                  <span className="text-xs text-muted-foreground ml-2">{contact.name} is typing...</span>
                </div>
              </div>
            </div>
          )}

          {/* Meme Caption Display */}
          {memeCaption && (
            <div className="flex justify-center">
              <Card className="bg-gradient-to-r from-yellow-400 to-orange-500 text-black p-4 max-w-md animate-pulse">
                <div className="text-center">
                  <div className="text-2xl mb-2">📸</div>
                  <div className="font-bold text-lg">MEME CAPTION:</div>
                  <div className="text-sm italic">"{memeCaption}"</div>
                </div>
              </Card>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="bg-card border-t border-border p-4">
        <div className="container max-w-2xl mx-auto">
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <Input
                placeholder="Type your rant..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                disabled={loading}
                className="bg-input border-border rounded-full px-4 py-3 focus:ring-2 focus:ring-primary transition-all"
              />
            </div>
            <Button
              onClick={sendMessage}
              disabled={loading || !newMessage.trim()}
              size="icon"
              className="bg-gradient-to-r from-primary to-secondary rounded-full h-12 w-12 hover:opacity-90 transition-all"
            >
              <Send className="h-5 w-5" />
            </Button>
          </div>
          {specialMode !== 'normal' && (
            <div className="mt-2 text-center">
              <Badge variant="secondary" className="bg-gradient-to-r from-orange-500 to-red-500 text-white">
                {specialMode === 'roast' && "🔥 Roast Mode Active"}
                {specialMode === 'worst_case' && "⚠️ Worst Case Mode Active"}
                {specialMode === 'meme' && "📸 Meme Mode Active"}
              </Badge>
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};

export default Chat;
