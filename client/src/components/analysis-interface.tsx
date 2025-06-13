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
        <Card className="glass-morphism float-animation mb-12 border border-white/30">
          <CardContent className="p-8">
            <div className="text-center mb-8">
              <h3 className="text-4xl font-modern font-bold mb-3 text-[#323232]">
                Literary Analysis
              </h3>
              <p className="text-lg text-[#323232]">
                Enter your text or upload a file to begin analysis
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between mb-6 glass-morphism p-4 rounded-xl">
                <div className="flex items-center space-x-3">
                  <BookOpen className="h-5 w-5 text-white" />
                  <Label htmlFor="mode-toggle" className="text-base font-medium text-white">
                    {isPoetryMode ? "Poetry Mode" : "Book Mode"}
                  </Label>
                </div>
                <div className="flex items-center space-x-3">
                  <span className="text-sm text-[#000000cc]">Book</span>
                  <Switch
                    id="mode-toggle"
                    checked={isPoetryMode}
                    onCheckedChange={setIsPoetryMode}
                  />
                  <span className="text-sm text-[#000000cc]">Poetry</span>
                </div>
              </div>
              
              <div className="space-y-6">
                <div className="bg-white/10 p-4 rounded-xl border-2 border-white/40">
                  <Label htmlFor="title" className="text-base font-medium text-white block mb-2">
                    📖 {isPoetryMode ? "Poem Title" : "Book/Chapter Title"} (Optional)
                  </Label>
                  <Input
                    id="title"
                    placeholder={isPoetryMode ? "Enter poem title here..." : "Enter book or chapter title here..."}
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    className="w-full bg-white border-2 border-gray-300 text-gray-800 placeholder:text-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg px-4 py-3"
                  />
                </div>
                <div className="bg-white/10 p-4 rounded-xl border-2 border-white/40">
                  <Label htmlFor="author" className="text-base font-medium text-white block mb-2">
                    ✍️ {isPoetryMode ? "Poet" : "Author"} (Optional)
                  </Label>
                  <Input
                    id="author"
                    placeholder={isPoetryMode ? "Enter poet name here..." : "Enter author name here..."}
                    value={formData.author}
                    onChange={(e) =>
                      setFormData({ ...formData, author: e.target.value })
                    }
                    className="w-full bg-white border-2 border-gray-300 text-gray-800 placeholder:text-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg px-4 py-3"
                  />
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="bg-white/10 p-6 rounded-xl border-2 border-white/40">
                <Label htmlFor="sourceText" className="text-lg font-medium text-white block mb-3">
                  📝 {isPoetryMode ? "Poetry Text" : "Book Text"} (Required)
                </Label>
                <Textarea
                  id="sourceText"
                  placeholder={isPoetryMode 
                    ? "Paste or type your poem here...\n\nExample:\nShall I compare thee to a summer's day?\nThou art more lovely and more temperate..." 
                    : "Paste or type your book excerpt here...\n\nExample:\nIt was the best of times, it was the worst of times,\nit was the age of wisdom, it was the age of foolishness..."
                  }
                  value={formData.sourceText}
                  onChange={(e) =>
                    setFormData({ ...formData, sourceText: e.target.value })
                  }
                  className="w-full min-h-[250px] text-base resize-y bg-white border-2 border-gray-300 text-gray-800 placeholder:text-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg px-4 py-4"
                  required
                />
                <p className="text-sm text-white/90 mt-2 bg-blue-500/20 px-3 py-1 rounded">
                  ⚠️ Minimum 50 characters required for analysis
                </p>
              </div>

              {/* Custom Themes Section */}
              <div className="space-y-4 bg-white/10 p-6 rounded-xl border-2 border-white/40">
                <Label className="text-base font-medium text-white flex items-center">
                  <Sparkles className="h-4 w-4 mr-2 text-white" />
                  ✨ Custom Themes (Optional)
                </Label>
                <p className="text-sm text-white/90">
                  Add specific themes you want the AI to focus on during analysis.
                </p>
                
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g., Love and Loss, Coming of Age, Nature..."
                    value={newTheme}
                    onChange={(e) => setNewTheme(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && e.preventDefault()}
                    className="flex-1 bg-white border-2 border-gray-300 text-gray-800 placeholder:text-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg px-4 py-2"
                  />
                  <Button
                    type="button"
                    onClick={addCustomTheme}
                    variant="outline"
                    disabled={!newTheme.trim()}
                    className="bg-blue-500 border-2 border-blue-500 text-white hover:bg-blue-600 hover:border-blue-600 px-6 py-2 rounded-lg"
                  >
                    Add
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
                <div className="space-y-4 glass-morphism p-6 rounded-xl">
                  <Progress value={analysisProgress} className="w-full" />
                  <p className="text-sm text-center text-white">
                    {analysisStatus || "Processing..."}
                  </p>
                </div>
              )}

              <Button
                type="submit"
                disabled={isAnalyzing}
                className="w-full gradient-accent text-white font-medium py-4 text-lg hover:opacity-90 transition-opacity rounded-xl shadow-lg"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-3 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Edit className="h-5 w-5 mr-3" />
                    Analyze {isPoetryMode ? "Poetry" : "Text"}
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Analysis Results */}
        {analysisLoading && (
          <div className="text-center py-8 modern-card">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
            <p className="text-gray-800 mt-2">Loading analysis results...</p>
          </div>
        )}

        {currentAnalysis && currentAnalysis.themes && (
          <div className="space-y-8">
            <div className="text-center modern-card p-8">
              <h4 className="text-3xl font-bold gradient-text mb-4">
                Analysis Results
              </h4>
              {currentAnalysis.title && (
                <p className="text-lg text-gray-800">
                  {currentAnalysis.title}
                  {currentAnalysis.author && ` by ${currentAnalysis.author}`}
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