import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Search, Edit, Sparkles } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import ThemeCard from "./theme-card";
import type { Analysis, AnalyzeRequest } from "@shared/schema";

interface Poem {
  title: string;
  author: string;
  lines: string[];
  linecount: number;
}

export default function AnalysisInterface() {
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    sourceText: "",
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Poem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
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
                // Fetch the completed analysis separately to avoid SSE size limits
                try {
                  const response = await fetch(`/api/analyses/${data.analysisId}`);
                  if (response.ok) {
                    const analysis = await response.json();
                    console.log('Analysis fetched successfully:', analysis);
                    setCurrentAnalysisId(analysis.id);
                    queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
                    toast({
                      title: "Analysis Complete",
                      description: "Your literary analysis has been generated successfully.",
                    });
                    
                    setTimeout(() => {
                      const element = document.getElementById("analysisResults");
                      if (element) {
                        element.scrollIntoView({ behavior: "smooth", block: "start" });
                      }
                    }, 100);
                    return; // Exit the reader loop since we're done
                  } else {
                    throw new Error('Failed to fetch completed analysis');
                  }
                } catch (fetchError) {
                  console.error('Error fetching analysis:', fetchError);
                  toast({
                    title: "Analysis Completed",
                    description: "Analysis finished but there was an issue displaying results. Please refresh the page.",
                    variant: "destructive",
                  });
                }
              }
              
              if (data.type === 'error') {
                throw new Error(data.error);
              }
            } catch (parseError) {
              console.log("Could not parse SSE data:", line, parseError);
            }
          }
        }
      }
    } catch (error) {
      toast({
        title: "Analysis Failed",
        description: error instanceof Error ? error.message : "Failed to analyze the text. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
      setAnalysisProgress(0);
      setAnalysisStatus("");
    }
  };



  const handleSubmit = () => {
    if (formData.sourceText.trim().length < 50) {
      toast({
        title: "Text Too Short",
        description: "Please enter at least 50 characters for meaningful analysis.",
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

  const handleSearchPoems = async () => {
    if (!searchQuery.trim()) {
      toast({
        title: "Search Query Required",
        description: "Please enter a search term (author, title, or keyword).",
        variant: "destructive",
      });
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(`/api/search-poems?query=${encodeURIComponent(searchQuery)}`);
      const poems = await response.json();
      
      if (!response.ok) {
        throw new Error(poems.message || "Search failed");
      }

      setSearchResults(poems);
      if (poems.length === 0) {
        toast({
          title: "No Results",
          description: "No poems found matching your search. Try different keywords.",
        });
      }
    } catch (error) {
      toast({
        title: "Search Failed",
        description: error instanceof Error ? error.message : "Failed to search poems.",
        variant: "destructive",
      });
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectPoem = (poem: Poem) => {
    const sourceText = poem.lines.join('\n');
    startAnalysis({
      title: poem.title,
      author: poem.author,
      sourceText,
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
    <section id="analyze" className="py-16 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card className="shadow-lg border border-gray-100 mb-12">
          <CardContent className="p-8">
            <div className="text-center mb-8">
              <h3 className="text-3xl font-playfair font-semibold text-primary mb-3">
                Literary Analysis
              </h3>
              <p className="text-secondary text-lg">
                Enter your text or search for a published work to begin analysis
              </p>
            </div>

            <Tabs defaultValue="text" className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-8">
                <TabsTrigger value="text" className="flex items-center gap-2">
                  <Edit className="h-4 w-4" />
                  Direct Text
                </TabsTrigger>
                <TabsTrigger value="search" className="flex items-center gap-2">
                  <Search className="h-4 w-4" />
                  Search Poems
                </TabsTrigger>
              </TabsList>

              <TabsContent value="text" className="space-y-6">
                <div>
                  <Label htmlFor="sourceText" className="text-sm font-semibold text-primary mb-2">
                    Text to Analyze
                  </Label>
                  <Textarea
                    id="sourceText"
                    placeholder="Paste your text here for analysis. This could be a poem, short story excerpt, novel chapter, or any literary text you'd like to explore. There's no length limit - paste entire books, plays, or manuscripts..."
                    className="h-96 font-garamond text-base leading-relaxed resize-y min-h-96 max-h-screen"
                    value={formData.sourceText}
                    onChange={(e) =>
                      setFormData({ ...formData, sourceText: e.target.value })
                    }
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title" className="text-sm font-semibold text-primary mb-2">
                      Title (Optional)
                    </Label>
                    <Input
                      id="title"
                      placeholder="Enter title of the work"
                      value={formData.title}
                      onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="author" className="text-sm font-semibold text-primary mb-2">
                      Author (Optional)
                    </Label>
                    <Input
                      id="author"
                      placeholder="Enter author name"
                      value={formData.author}
                      onChange={(e) =>
                        setFormData({ ...formData, author: e.target.value })
                      }
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="search" className="space-y-6">
                <div className="flex gap-2">
                  <Input
                    placeholder="Search by author, title, or keywords..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSearchPoems()}
                    className="flex-1"
                  />
                  <Button 
                    onClick={handleSearchPoems}
                    disabled={isSearching}
                    className="bg-accent hover:bg-accent/90"
                  >
                    {isSearching ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Search className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                
                {searchResults.length > 0 && (
                  <div className="grid gap-4 max-h-96 overflow-y-auto">
                    {searchResults.map((poem, index) => (
                      <div
                        key={index}
                        className="border rounded-lg p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                        onClick={() => handleSelectPoem(poem)}
                      >
                        <h4 className="font-semibold text-primary">{poem.title}</h4>
                        <p className="text-sm text-secondary mb-2">by {poem.author}</p>
                        <p className="text-xs text-muted-foreground">
                          {poem.linecount} lines
                        </p>
                        {poem.lines.slice(0, 3).map((line, i) => (
                          <p key={i} className="text-sm text-gray-600 italic">
                            {line}
                          </p>
                        ))}
                        {poem.lines.length > 3 && (
                          <p className="text-xs text-muted-foreground mt-1">
                            ...and {poem.lines.length - 3} more lines
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>

            {/* Custom Themes Section */}
            <div className="mt-8 space-y-4">
              <div>
                <Label htmlFor="customTheme" className="text-sm font-semibold text-primary mb-2">
                  Custom Themes (Optional)
                </Label>
                <p className="text-xs text-muted-foreground mb-2">
                  Add specific themes you want the analysis to focus on
                </p>
                <div className="flex gap-2">
                  <Input
                    id="customTheme"
                    placeholder="e.g., Social justice, Nature imagery"
                    value={newTheme}
                    onChange={(e) => setNewTheme(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && addCustomTheme()}
                  />
                  <Button onClick={addCustomTheme} variant="outline" size="sm">
                    Add
                  </Button>
                </div>
              </div>
              
              {customThemes.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {customThemes.map((theme) => (
                    <div
                      key={theme}
                      className="flex items-center gap-1 bg-accent/10 text-accent px-2 py-1 rounded-md text-sm"
                    >
                      <span>{theme}</span>
                      <button
                        onClick={() => removeCustomTheme(theme)}
                        className="text-gray-500 hover:text-red-500"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Progress Bar */}
            {isAnalyzing && (
              <div className="mt-6 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-secondary">{analysisStatus}</span>
                  <span className="text-secondary">{analysisProgress}%</span>
                </div>
                <Progress value={analysisProgress} className="w-full" />
              </div>
            )}

            <Button
              onClick={handleSubmit}
              disabled={isAnalyzing}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-4 mt-6 text-[20px] font-bold"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-5 w-5" />
                  Analyze Literature
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Analysis Results */}
        {(currentAnalysis || analysisLoading) && (
          <div id="analysisResults" className="space-y-8">
            {analysisLoading ? (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-accent" />
                <p className="text-secondary">Loading analysis results...</p>
              </div>
            ) : currentAnalysis ? (
              <>
                <div className="text-center mb-12">
                  <h3 className="text-3xl font-playfair font-semibold text-primary mb-3">
                    Analysis Results
                  </h3>
                  <div className="flex items-center justify-center space-x-4 text-secondary">
                    <span className="font-medium">
                      {currentAnalysis.title && currentAnalysis.author
                        ? `"${currentAnalysis.title}" by ${currentAnalysis.author}`
                        : currentAnalysis.title
                        ? `"${currentAnalysis.title}"`
                        : "Literary Analysis"}
                    </span>
                    <span className="text-gray-300">•</span>
                    <span className="text-sm">
                      {currentAnalysis.themes?.length || 0} themes identified
                    </span>
                  </div>
                </div>

                <div className="space-y-8">
                  {currentAnalysis.themes?.map((theme, index) => (
                    <ThemeCard key={theme.id} theme={theme} index={index} />
                  )) || <div className="text-center text-gray-500">No themes found</div>}
                </div>

                <Card className="bg-gradient-to-br from-highlight to-gray-100 mt-12">
                  <CardContent className="p-8">
                    <h4 className="text-2xl font-playfair font-semibold text-primary mb-4 text-center">
                      Analysis Summary
                    </h4>
                    <p className="text-secondary text-center max-w-3xl mx-auto leading-relaxed">
                      This literary analysis has identified {currentAnalysis.themes?.length || 0} major themes
                      that work together to create the text's deeper meaning. Each theme is supported
                      by specific textual evidence and enhanced through various literary techniques,
                      demonstrating the complexity and richness of the work.
                    </p>
                  </CardContent>
                </Card>
              </>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}