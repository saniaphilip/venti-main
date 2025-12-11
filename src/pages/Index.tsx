import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Copy, Send, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const [vent, setVent] = useState("");
  const [persona, setPersona] = useState("snake");
  const [intensity, setIntensity] = useState(1);
  const [messages, setMessages] = useState<string[]>([]);
  const [memeCaption, setMemeCaption] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const intensityMap = ["playful", "ironic", "savage"];

  const handleGenerate = async () => {
    if (!vent.trim()) {
      toast({
        title: "Oops!",
        description: "Tell me who's bothering you first!",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    setMessages([]);
    setMemeCaption("");

    try {
      const { data, error } = await supabase.functions.invoke('generate-roast', {
        body: {
          vent: vent.trim(),
          persona,
          intensity: intensityMap[intensity]
        }
      });

      if (error) throw error;

      if (data.messages) {
        setMessages(data.messages);
      }
      if (data.memeCaption) {
        setMemeCaption(data.memeCaption);
      }
    } catch (error: any) {
      console.error('Error generating roast:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to generate roast. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied!",
      description: "Roast copied to clipboard",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <div className="container max-w-4xl mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12 space-y-4">
          <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-primary via-secondary to-primary bg-clip-text text-transparent animate-[slideIn_0.6s_ease-out]">
            VENTI 💬
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto animate-[slideIn_0.6s_ease-out_0.1s_both]">
            Create fake contacts and vent to AI personas that respond with their unique personalities. It's like WhatsApp for your rants!
          </p>
          <p className="text-sm text-muted-foreground/70 animate-[slideIn_0.6s_ease-out_0.2s_both]">
            (Don't worry, they'll never see this. It's just for fun! 😈)
          </p>
        </div>

        {/* Main Input Card */}
        <Card className="p-6 md:p-8 mb-8 bg-card border-border shadow-[var(--shadow-card)] animate-[slideIn_0.6s_ease-out_0.3s_both]">
          <div className="space-y-6">
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                What's bothering you?
              </label>
              <Textarea
                placeholder="Type your vent here... (e.g., 'My coworker keeps stealing my lunch from the fridge')"
                value={vent}
                onChange={(e) => setVent(e.target.value)}
                className="min-h-32 bg-input border-border text-foreground resize-none focus:ring-2 focus:ring-primary transition-all"
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {vent.length}/500 characters
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  Roast Persona
                </label>
                <Select value={persona} onValueChange={setPersona}>
                  <SelectTrigger className="bg-input border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="snake">🐍 The Snake - Sly & Condescending</SelectItem>
                    <SelectItem value="drama_queen">👑 Drama Queen - Theatrical</SelectItem>
                    <SelectItem value="oblivious">😊 Oblivious - Cheerfully Clueless</SelectItem>
                    <SelectItem value="stoic">🗿 Stoic - Dry Humor</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">
                  Intensity: {intensityMap[intensity].toUpperCase()}
                </label>
                <Slider
                  value={[intensity]}
                  onValueChange={(val) => setIntensity(val[0])}
                  max={2}
                  step={1}
                  className="mt-2"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>Playful</span>
                  <span>Ironic</span>
                  <span>Savage</span>
                </div>
              </div>
            </div>

            <Button
              onClick={handleGenerate}
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-primary to-secondary hover:opacity-90 text-primary-foreground font-semibold py-6 text-lg transition-all"
            >
              {isLoading ? (
                <>
                  <Sparkles className="mr-2 h-5 w-5 animate-spin" />
                  Generating Roast...
                </>
              ) : (
                <>
                  <Send className="mr-2 h-5 w-5" />
                  Generate Roast
                </>
              )}
            </Button>
          </div>
        </Card>

        {/* Results Section */}
        {messages.length > 0 && (
          <div className="space-y-4 animate-[slideIn_0.6s_ease-out]">
            <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-primary" />
              Your Roast:
            </h2>
            
            {messages.map((msg, idx) => (
              <Card
                key={idx}
                className="p-4 bg-muted/50 border-border group hover:shadow-[var(--shadow-glow)] transition-all cursor-pointer"
                onClick={() => copyToClipboard(msg)}
              >
                <div className="flex items-start justify-between gap-4">
                  <p className="text-foreground flex-1">{msg}</p>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation();
                      copyToClipboard(msg);
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}

            {memeCaption && (
              <Card className="p-6 bg-gradient-to-br from-primary/10 to-secondary/10 border-primary/20">
                <h3 className="text-lg font-semibold text-foreground mb-2 flex items-center gap-2">
                  📸 Meme Caption:
                </h3>
                <p className="text-foreground italic text-lg">"{memeCaption}"</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => copyToClipboard(memeCaption)}
                >
                  <Copy className="mr-2 h-4 w-4" />
                  Copy Caption
                </Button>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;
