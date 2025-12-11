import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { X, Plus, Sparkles } from "lucide-react";

interface UserPersonalitySetupProps {
  onComplete: (personalityWords: string[]) => void;
  onSkip: () => void;
}

const suggestedWords = [
  "sarcastic", "dramatic", "chill", "anxious", "overthinking", 
  "sassy", "blunt", "sensitive", "confident", "awkward",
  "witty", "moody", "energetic", "laid-back", "perfectionist",
  "chaotic", "organized", "spontaneous", "analytical", "emotional"
];

export const UserPersonalitySetup = ({ onComplete, onSkip }: UserPersonalitySetupProps) => {
  const [personalityWords, setPersonalityWords] = useState<string[]>([]);
  const [customWord, setCustomWord] = useState("");

  const addWord = (word: string) => {
    if (word && !personalityWords.includes(word) && personalityWords.length < 5) {
      setPersonalityWords(prev => [...prev, word]);
    }
  };

  const removeWord = (word: string) => {
    setPersonalityWords(prev => prev.filter(w => w !== word));
  };

  const handleCustomWordAdd = () => {
    if (customWord.trim()) {
      addWord(customWord.trim().toLowerCase());
      setCustomWord("");
    }
  };

  const handleComplete = () => {
    if (personalityWords.length > 0) {
      onComplete(personalityWords);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Sparkles className="h-8 w-8 text-primary" />
          <h2 className="text-2xl font-bold text-foreground">
            Describe Yourself
          </h2>
        </div>
        <p className="text-muted-foreground">
          Help us tailor the AI responses to your personality! Choose 3-5 words that describe you.
        </p>
      </div>

      {/* Selected Words */}
      <Card className="p-6 bg-card border-border">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground">
            Your Personality ({personalityWords.length}/5)
          </h3>
          
          {personalityWords.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">
              No words selected yet. Choose from suggestions below or add your own!
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {personalityWords.map((word, index) => (
                <Badge
                  key={index}
                  variant="default"
                  className="bg-gradient-to-r from-primary to-secondary text-primary-foreground px-3 py-1"
                >
                  {word}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="ml-2 h-4 w-4 p-0 hover:bg-primary-foreground/20"
                    onClick={() => removeWord(word)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Custom Word Input */}
      <Card className="p-6 bg-card border-border">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground">
            Add Your Own Word
          </h3>
          <div className="flex gap-2">
            <Input
              placeholder="Type a word that describes you..."
              value={customWord}
              onChange={(e) => setCustomWord(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleCustomWordAdd()}
              className="bg-input border-border"
              disabled={personalityWords.length >= 5}
            />
            <Button
              onClick={handleCustomWordAdd}
              disabled={!customWord.trim() || personalityWords.length >= 5}
              className="bg-gradient-to-r from-primary to-secondary"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Suggested Words */}
      <Card className="p-6 bg-card border-border">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground">
            Suggested Words
          </h3>
          <div className="flex flex-wrap gap-2">
            {suggestedWords.map((word, index) => (
              <Button
                key={index}
                variant="outline"
                size="sm"
                onClick={() => addWord(word)}
                disabled={personalityWords.includes(word) || personalityWords.length >= 5}
                className="hover:bg-muted"
              >
                {word}
              </Button>
            ))}
          </div>
        </div>
      </Card>

      {/* Actions */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={onSkip}
          className="flex items-center gap-2"
        >
          Skip for Now
        </Button>

        <Button
          onClick={handleComplete}
          disabled={personalityWords.length === 0}
          className="flex items-center gap-2 bg-gradient-to-r from-primary to-secondary"
        >
          <Sparkles className="w-4 h-4" />
          Complete Setup
        </Button>
      </div>
    </div>
  );
};

