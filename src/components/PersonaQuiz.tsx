import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, ArrowRight, Check, Upload, User } from "lucide-react";

interface QuizQuestion {
  id: string;
  question: string;
  optionA: string;
  optionB: string;
  personalityTraitA: string;
  personalityTraitB: string;
}

const quizQuestions: QuizQuestion[] = [
  {
    id: "right_vs_happy",
    question: "Would they rather be right or be happy?",
    optionA: "Be right",
    optionB: "Be happy",
    personalityTraitA: "argumentative",
    personalityTraitB: "easygoing"
  },
  {
    id: "ghost_vs_apologize",
    question: "Would they rather ghost or apologize?",
    optionA: "Ghost",
    optionB: "Apologize",
    personalityTraitA: "avoidant",
    personalityTraitB: "accountable"
  },
  {
    id: "essays_vs_one_word",
    question: "Would they rather text in essays or one-word replies?",
    optionA: "Essays",
    optionB: "One-word replies",
    personalityTraitA: "verbose",
    personalityTraitB: "laconic"
  },
  {
    id: "confront_vs_ignore",
    question: "Would they rather confront drama or ignore it?",
    optionA: "Confront",
    optionB: "Ignore",
    personalityTraitA: "dramatic",
    personalityTraitB: "peaceful"
  },
  {
    id: "plan_vs_spontaneous",
    question: "Would they rather plan everything or be spontaneous?",
    optionA: "Plan everything",
    optionB: "Be spontaneous",
    personalityTraitA: "controlling",
    personalityTraitB: "flexible"
  }
];

interface PersonaQuizProps {
  contactName: string;
  onComplete: (personalityTraits: string[], avatarUrl?: string) => void;
  onBack: () => void;
}

export const PersonaQuiz = ({ contactName, onComplete, onBack }: PersonaQuizProps) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string>("");

  const question = quizQuestions[currentQuestion];
  const progress = ((currentQuestion + 1) / quizQuestions.length) * 100;

  const handleAnswer = (option: 'A' | 'B') => {
    const answer = option === 'A' ? question.personalityTraitA : question.personalityTraitB;
    setAnswers(prev => ({ ...prev, [question.id]: answer }));
    setSelectedOption(option);
  };

  const handleNext = () => {
    if (currentQuestion < quizQuestions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
      setSelectedOption(null);
    } else {
      // Quiz complete, process results
      const personalityTraits = Object.values(answers);
      onComplete(personalityTraits, avatarUrl || undefined);
    }
  };

  const handleAvatarUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setAvatarUrl(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
      setSelectedOption(answers[quizQuestions[currentQuestion - 1].id] ? 'A' : 'B');
    }
  };

  const isLastQuestion = currentQuestion === quizQuestions.length - 1;
  const canProceed = selectedOption !== null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-bold text-foreground">
          Personality Quiz for {contactName}
        </h2>
        <p className="text-muted-foreground">
          Help us understand their personality with these fun questions!
        </p>
        
        {/* Avatar Upload */}
        <div className="flex items-center justify-center gap-4 mt-4">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center overflow-hidden">
            {avatarUrl ? (
              <img 
                src={avatarUrl} 
                alt="Profile" 
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="h-8 w-8 text-muted-foreground" />
            )}
          </div>
          <div>
            <label htmlFor="avatar-upload" className="cursor-pointer">
              <Button variant="outline" size="sm" asChild>
                <span>
                  <Upload className="h-4 w-4 mr-2" />
                  Add Photo
                </span>
              </Button>
            </label>
            <input
              id="avatar-upload"
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Question {currentQuestion + 1} of {quizQuestions.length}</span>
          <span>{Math.round(progress)}% complete</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Question Card */}
      <Card className="p-6 bg-card border-border">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground text-center">
            {question.question}
          </h3>
          
          <div className="space-y-3">
            <Button
              variant={selectedOption === 'A' ? "default" : "outline"}
              className={`w-full h-16 text-left justify-start ${
                selectedOption === 'A' 
                  ? "bg-gradient-to-r from-primary to-secondary text-primary-foreground" 
                  : "hover:bg-muted"
              }`}
              onClick={() => handleAnswer('A')}
            >
              <div className="flex items-center gap-3">
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  selectedOption === 'A' 
                    ? "border-primary-foreground" 
                    : "border-muted-foreground"
                }`}>
                  {selectedOption === 'A' && <Check className="w-4 h-4" />}
                </div>
                <span className="font-medium">{question.optionA}</span>
              </div>
            </Button>

            <Button
              variant={selectedOption === 'B' ? "default" : "outline"}
              className={`w-full h-16 text-left justify-start ${
                selectedOption === 'B' 
                  ? "bg-gradient-to-r from-primary to-secondary text-primary-foreground" 
                  : "hover:bg-muted"
              }`}
              onClick={() => handleAnswer('B')}
            >
              <div className="flex items-center gap-3">
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                  selectedOption === 'B' 
                    ? "border-primary-foreground" 
                    : "border-muted-foreground"
                }`}>
                  {selectedOption === 'B' && <Check className="w-4 h-4" />}
                </div>
                <span className="font-medium">{question.optionB}</span>
              </div>
            </Button>
          </div>
        </div>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={currentQuestion === 0 ? onBack : handlePrevious}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          {currentQuestion === 0 ? "Back to Setup" : "Previous"}
        </Button>

        <Button
          onClick={handleNext}
          disabled={!canProceed}
          className="flex items-center gap-2 bg-gradient-to-r from-primary to-secondary"
        >
          {isLastQuestion ? "Complete Quiz" : "Next"}
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

