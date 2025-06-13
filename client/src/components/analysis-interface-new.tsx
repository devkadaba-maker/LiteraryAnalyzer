import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Loader2, Edit, Sparkles, BookOpen, Upload } from "lucide-react";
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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('File upload failed');
      }

      const result = await response.json();
      
      setFormData(prev => ({
        ...prev,
        sourceText: result.content,
        title: result.title || prev.title,
        author: result.author || prev.author,
      }));

      toast({
        title: "File Uploaded",
        description: "File content has been loaded successfully.",
      });
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: error instanceof Error ? error.message : "Failed to upload file",
        variant: "destructive",
      });
    }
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
    <section id="analyze" className="py-16 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card className="shadow-lg border border-gray-100 mb-12">
          <CardContent className="p-8">
            <div className="text-center mb-8">
              <h3 className="text-3xl font-playfair font-semibold text-primary mb-3">
                Literary Analysis
              </h3>
              <p className="text-secondary text-lg">
                Enter your text or upload a file to begin analysis
              </p>
            </div>

            <Tabs defaultValue="direct" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="direct">Direct Text</TabsTrigger>
                <TabsTrigger value="file">Upload File</TabsTrigger>
              </TabsList>

              <TabsContent value="direct" className="space-y-6">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center space-x-3">
                    <BookOpen className="h-5 w-5 text-primary" />
                    <Label htmlFor="mode-toggle" className="text-base font-medium text-secondary">
                      {isPoetryMode ? "Poetry Mode" : "Book Mode"}
                    </Label>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className="text-sm text-secondary">Book</span>
                    <Switch
                      id="mode-toggle"
                      checked={isPoetryMode}
                      onCheckedChange={setIsPoetryMode}
                    />
                    <span className="text-sm text-secondary">Poetry</span>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="title" className="text-base font-medium text-secondary">
                      {isPoetryMode ? "Poem Title" : "Book/Chapter Title"} (Optional)
                    </Label>
                    <Input
                      id="title"
                      placeholder={isPoetryMode ? "Enter poem title" : "Enter book or chapter title"}
                      value={formData.title}
                      onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="author" className="text-base font-medium text-secondary">
                      {isPoetryMode ? "Poet" : "Author"} (Optional)
                    </Label>
                    <Input
                      id="author"
                      placeholder={isPoetryMode ? "Enter poet name" : "Enter author name"}
                      value={formData.author}
                      onChange={(e) =>
                        setFormData({ ...formData, author: e.target.value })
                      }
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="file" className="space-y-6">
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-accent transition-colors">
                  <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h4 className="text-lg font-medium text-secondary mb-2">
                    Upload Literary Text
                  </h4>
                  <p className="text-sm text-muted-foreground mb-4">
                    Supported formats: TXT, MD, RTF, CSV, JSON (Max 5MB)
                  </p>
                  <input
                    type="file"
                    accept=".txt,.md,.rtf,.csv,.json"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="file-upload"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById('file-upload')?.click()}
                    className="border-accent text-accent hover:bg-accent hover:text-white"
                  >
                    Choose File
                  </Button>
                </div>
              </TabsContent>
            </Tabs>

            <form onSubmit={handleSubmit} className="space-y-6 mt-8">
              <div>
                <Label htmlFor="sourceText" className="text-base font-medium text-secondary">
                  {isPoetryMode ? "Poetry Text" : "Book Text"}
                </Label>
                <Textarea
                  id="sourceText"
                  placeholder={isPoetryMode 
                    ? "Paste or type your poem here..." 
                    : "Paste or type your book excerpt here..."
                  }
                  value={formData.sourceText}
                  onChange={(e) =>
                    setFormData({ ...formData, sourceText: e.target.value })
                  }
                  className="min-h-[200px] font-mono text-sm resize-y"
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Minimum 50 characters required
                </p>
              </div>

              {/* Custom Themes Section */}
              <div className="space-y-4">
                <Label className="text-base font-medium text-secondary flex items-center">
                  <Sparkles className="h-4 w-4 mr-2" />
                  Custom Themes (Optional)
                </Label>
                <p className="text-sm text-muted-foreground">
                  Add specific themes you want the AI to focus on during analysis.
                </p>
                
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g., Love and Loss, Coming of Age, Nature..."
                    value={newTheme}
                    onChange={(e) => setNewTheme(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && e.preventDefault()}
                  />
                  <Button
                    type="button"
                    onClick={addCustomTheme}
                    variant="outline"
                    disabled={!newTheme.trim()}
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
                <div className="space-y-4">
                  <Progress value={analysisProgress} className="w-full" />
                  <p className="text-sm text-center text-muted-foreground">
                    {analysisStatus || "Processing..."}
                  </p>
                </div>
              )}

              <Button
                type="submit"
                disabled={isAnalyzing}
                className="w-full bg-accent hover:bg-accent/90 text-white font-medium py-3"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Edit className="h-4 w-4 mr-2" />
                    Analyze {isPoetryMode ? "Poetry" : "Text"}
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Analysis Results */}
        {analysisLoading && (
          <div className="text-center py-8">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-accent" />
            <p className="text-secondary mt-2">Loading analysis results...</p>
          </div>
        )}

        {currentAnalysis && currentAnalysis.themes && (
          <div className="space-y-8">
            <div className="text-center">
              <h4 className="text-2xl font-playfair font-semibold text-primary mb-2">
                Analysis Results
              </h4>
              {currentAnalysis.title && (
                <p className="text-lg text-secondary">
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