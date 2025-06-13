import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Loader2, Edit, Sparkles, BookOpen } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import ThemeCard from "./theme-card";
import type { Analysis, AnalyzeRequest } from "@shared/schema";

export default function AnalysisInterface() {
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    sourceText: "",
  });
  const [isPoetryMode, setIsPoetryMode] = useState(false);
  const [currentAnalysisId, setCurrentAnalysisId] = useState<number | null>(null);
  const [customThemes, setCustomThemes] = useState<string[]>([]);
  const [newTheme, setNewTheme] = useState("");
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisStatus, setAnalysisStatus] = useState("");
  const { toast } = useToast();

  const { data: currentAnalysis, isLoading: analysisLoading } = useQuery<Analysis>({
    queryKey: [`/api/analyses/${currentAnalysisId}`],
    enabled: !!currentAnalysisId,
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const startAnalysis = async (data: AnalyzeRequest) => {
    setIsAnalyzing(true);
    setAnalysisProgress(0);
    setAnalysisStatus("Starting analysis...");

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error("Failed to start analysis stream");

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              console.log('SSE received:', data);
              
              if (data.progress !== undefined) {
                setAnalysisProgress(data.progress);
                setAnalysisStatus(data.status || "");
              }
              
              if (data.type === 'complete' && data.analysisId) {
                console.log('Completion event received, fetching analysis:', data.analysisId);
                setCurrentAnalysisId(data.analysisId);
                
                // Fetch the complete analysis
                const analysisResponse = await fetch(`/api/analyses/${data.analysisId}`);
                const analysis = await analysisResponse.json();
                console.log('Analysis fetched successfully:', analysis);
                
                toast({
                  title: "Analysis Complete!",
                  description: `Found ${analysis.themes?.length || 0} themes with detailed insights.`,
                });
              }
            } catch (e) {
              console.error('Error parsing SSE data:', e);
            }
          }
        }
      }
    } catch (error) {
      console.error('Analysis error:', error);
      toast({
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "Failed to analyze text",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.sourceText.trim()) {
      toast({
        title: "Text Required",
        description: "Please enter some text to analyze.",
        variant: "destructive",
      });
      return;
    }

    if (formData.sourceText.length < 50) {
      toast({
        title: "Text Too Short",
        description: "Please provide at least 50 characters for meaningful analysis.",
        variant: "destructive",
      });
      return;
    }

    startAnalysis({
      title: formData.title || undefined,
      author: formData.author || undefined,
      sourceText: formData.sourceText,
      customThemes: customThemes.length > 0 ? customThemes : undefined,
    });
  };

  

  const addCustomTheme = () => {
    if (newTheme.trim() && !customThemes.includes(newTheme.trim())) {
      setCustomThemes([...customThemes, newTheme.trim()]);
      setNewTheme("");
    }
  };

  const removeCustomTheme = (theme: string) => {
    setCustomThemes(customThemes.filter((t) => t !== theme));
  };

  return (
    <section id="analyze" className="py-16 relative z-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card className="modern-card float-animation mb-12">
          <CardContent className="p-8">
            <div className="text-center mb-8">
              <h3 className="text-4xl font-modern font-bold gradient-text mb-3">
                Literary Analysis
              </h3>
              <p className="text-gray-600 text-lg">
                Enter your text or upload a file to begin analysis
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between mb-6 glass-card p-4 neon-border">
                <div className="flex items-center space-x-3">
                  <BookOpen className="h-5 w-5 text-accent neon-text" />
                  <Label htmlFor="mode-toggle" className="text-base font-cyber font-medium text-accent">
                    {isPoetryMode ? "POETRY MODE" : "BOOK MODE"}
                  </Label>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-sm font-mono text-secondary">BOOK</span>
                  <Switch
                    id="mode-toggle"
                    checked={isPoetryMode}
                    onCheckedChange={setIsPoetryMode}
                    className="neon-glow"
                  />
                  <span className="text-sm font-mono text-secondary">POETRY</span>
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="title" className="text-base font-cyber font-medium text-accent">
                    {isPoetryMode ? "POEM TITLE" : "BOOK/CHAPTER TITLE"} [OPTIONAL]
                  </Label>
                  <Input
                    id="title"
                    placeholder={isPoetryMode ? "Enter poem title..." : "Enter book or chapter title..."}
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    className="glass-card neon-border font-mono focus:neon-glow"
                  />
                </div>
                <div>
                  <Label htmlFor="author" className="text-base font-cyber font-medium text-accent">
                    {isPoetryMode ? "POET" : "AUTHOR"} [OPTIONAL]
                  </Label>
                  <Input
                    id="author"
                    placeholder={isPoetryMode ? "Enter poet name..." : "Enter author name..."}
                    value={formData.author}
                    onChange={(e) =>
                      setFormData({ ...formData, author: e.target.value })
                    }
                    className="glass-card neon-border font-mono focus:neon-glow"
                  />
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="sourceText" className="text-base font-cyber font-medium text-accent">
                  {isPoetryMode ? "POETRY TEXT" : "BOOK TEXT"} [REQUIRED]
                </Label>
                <Textarea
                  id="sourceText"
                  placeholder={isPoetryMode 
                    ? "> Paste or type your poem here..." 
                    : "> Paste or type your book excerpt here..."
                  }
                  value={formData.sourceText}
                  onChange={(e) =>
                    setFormData({ ...formData, sourceText: e.target.value })
                  }
                  className="min-h-[200px] font-mono text-sm resize-y glass-card neon-border focus:neon-glow circuit-pattern"
                  required
                />
                <p className="text-xs font-mono text-accent mt-1">
                  {'>'} Minimum 50 characters required for neural processing
                </p>
              </div>

              {/* Custom Themes Section */}
              <div className="space-y-4 glass-card p-6 neon-border">
                <Label className="text-base font-cyber font-medium text-accent flex items-center">
                  <Sparkles className="h-4 w-4 mr-2 text-accent neon-text" />
                  CUSTOM THEMES [OPTIONAL]
                </Label>
                <p className="text-sm font-mono text-secondary">
                  {'>'} Specify themes for focused neural analysis
                </p>
                
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g., Love and Loss, Coming of Age, Nature..."
                    value={newTheme}
                    onChange={(e) => setNewTheme(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && e.preventDefault()}
                    className="glass-card neon-border font-mono focus:neon-glow"
                  />
                  <Button
                    type="button"
                    onClick={addCustomTheme}
                    variant="outline"
                    disabled={!newTheme.trim()}
                    className="glass-card neon-border font-cyber hover:neon-glow"
                  >
                    ADD
                  </Button>
                </div>

                {customThemes.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {customThemes.map((theme, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-accent/10 text-accent border border-accent/20"
                      >
                        {theme}
                        <button
                          type="button"
                          onClick={() => removeCustomTheme(theme)}
                          className="ml-2 hover:text-red-500"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {isAnalyzing && (
                <div className="space-y-4 glass-card p-6 neon-border">
                  <Progress value={analysisProgress} className="w-full neon-glow" />
                  <p className="text-sm text-center font-mono text-accent">
                    {'>'} {analysisStatus || "NEURAL PROCESSING..."}
                  </p>
                </div>
              )}

              <Button
                type="submit"
                disabled={isAnalyzing}
                className="w-full glass-card neon-border font-cyber font-bold py-4 text-lg hover:neon-glow scan-animation"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-3 animate-spin" />
                    ANALYZING...
                  </>
                ) : (
                  <>
                    <Edit className="h-5 w-5 mr-3" />
                    INITIATE {isPoetryMode ? "POETRY" : "TEXT"} ANALYSIS
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Analysis Results */}
        {analysisLoading && (
          <div className="text-center py-8 glass-card neon-border">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-accent neon-text" />
            <p className="text-accent font-mono mt-2">{'>'} LOADING ANALYSIS RESULTS...</p>
          </div>
        )}

        {currentAnalysis && currentAnalysis.themes && (
          <div className="space-y-8">
            <div className="text-center glass-card p-8 neon-border">
              <h4 className="text-3xl font-cyber font-bold text-primary neon-text mb-4">
                ANALYSIS RESULTS
              </h4>
              {currentAnalysis.title && (
                <p className="text-lg font-mono text-accent">
                  {'>'} {currentAnalysis.title}
                  {currentAnalysis.author && ` [AUTHOR: ${currentAnalysis.author}]`}
                </p>
              )}
            </div>

            <div className="grid gap-8 md:gap-12">
              {currentAnalysis.themes.map((theme, index) => (
                <ThemeCard key={theme.id} theme={theme} index={index} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}