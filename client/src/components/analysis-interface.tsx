import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Search, Edit, Sparkles, Upload } from "lucide-react";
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
  const [selectedPoem, setSelectedPoem] = useState<Poem | null>(null);
  const [currentAnalysisId, setCurrentAnalysisId] = useState<number | null>(null);
  const [customThemes, setCustomThemes] = useState<string[]>([]);
  const [newTheme, setNewTheme] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedPdfFile, setSelectedPdfFile] = useState<File | null>(null);
  const [convertedText, setConvertedText] = useState<string>("");
  const [showConverter, setShowConverter] = useState<boolean>(false);
  const { toast } = useToast();

  const { data: currentAnalysis, isLoading: analysisLoading } = useQuery<Analysis>({
    queryKey: [`/api/analyses/${currentAnalysisId}`],
    enabled: !!currentAnalysisId,
  });

  const analyzeMutation = useMutation({
    mutationFn: async (data: AnalyzeRequest) => {
      const response = await apiRequest("POST", "/api/analyze", data);
      return response.json();
    },
    onSuccess: (analysis: Analysis) => {
      setCurrentAnalysisId(analysis.id);
      queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
      toast({
        title: "Analysis Complete",
        description: "Your literary analysis has been generated successfully.",
      });
      
      // Scroll to results
      setTimeout(() => {
        const element = document.getElementById("analysisResults");
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 100);
    },
    onError: (error: Error) => {
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze the text. Please try again.",
        variant: "destructive",
      });
    },
  });

  const analyzePoemMutation = useMutation({
    mutationFn: async (poem: Poem) => {
      const response = await apiRequest("POST", "/api/analyze-poem", {
        title: poem.title,
        author: poem.author,
        lines: poem.lines,
      });
      return response.json();
    },
    onSuccess: (analysis: Analysis) => {
      setCurrentAnalysisId(analysis.id);
      queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
      toast({
        title: "Poem Analysis Complete",
        description: "Your poem analysis has been generated successfully.",
      });
      
      // Scroll to results
      setTimeout(() => {
        const element = document.getElementById("analysisResults");
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 100);
    },
    onError: (error: Error) => {
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze the poem. Please try again.",
        variant: "destructive",
      });
    },
  });

  const uploadFileMutation = useMutation({
    mutationFn: async (data: { file: File; title?: string; author?: string; customThemes?: string[] }) => {
      const formData = new FormData();
      formData.append('textFile', data.file);
      if (data.title) formData.append('title', data.title);
      if (data.author) formData.append('author', data.author);
      if (data.customThemes && data.customThemes.length > 0) {
        formData.append('customThemes', JSON.stringify(data.customThemes));
      }
      
      const response = await fetch('/api/upload-file', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to upload file');
      }
      
      return response.json();
    },
    onSuccess: (analysis: Analysis) => {
      setCurrentAnalysisId(analysis.id);
      setSelectedFile(null);
      queryClient.invalidateQueries({ queryKey: ["/api/analyses"] });
      toast({
        title: "File Analysis Complete",
        description: "Your file analysis has been generated successfully.",
      });
      
      // Scroll to results
      setTimeout(() => {
        const element = document.getElementById("analysisResults");
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 100);
    },
    onError: (error: Error) => {
      toast({
        title: "File Analysis Failed",
        description: error.message || "Failed to analyze the file. Please try again.",
        variant: "destructive",
      });
    },
  });

  const addCustomTheme = () => {
    if (newTheme.trim() && !customThemes.includes(newTheme.trim())) {
      setCustomThemes([...customThemes, newTheme.trim()]);
      setNewTheme("");
    }
  };

  const removeCustomTheme = (themeToRemove: string) => {
    setCustomThemes(customThemes.filter(theme => theme !== themeToRemove));
  };

  const handlePdfConvert = async (file: File) => {
    try {
      // Check if it's actually a PDF file
      const buffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(buffer);
      const header = new TextDecoder().decode(uint8Array.slice(0, 5));
      
      if (header === '%PDF-') {
        // Show manual instruction for PDF files
        setConvertedText(`Your file is a PDF. Please manually copy the text content:

Instructions:
1. Open your PDF file in a PDF viewer
2. Select all text content (Ctrl+A or Cmd+A)
3. Copy the selected text (Ctrl+C or Cmd+C)
4. Paste the text in the text area below
5. Click "Download as .txt" to save the converted file

This ensures you get clean, readable text for analysis.`);
        
        toast({
          title: "PDF Detected",
          description: "Please manually copy the text content from your PDF file.",
        });
      } else {
        // For other files, read as text
        const text = await file.text();
        setConvertedText(text);
        toast({
          title: "File Converted",
          description: "Your file content has been loaded. You can edit it below if needed.",
        });
      }
    } catch (error) {
      setConvertedText(`Error reading file. Please manually copy your content:

Instructions:
1. Open your file in an appropriate application
2. Select all text content (Ctrl+A or Cmd+A)  
3. Copy the selected text (Ctrl+C or Cmd+C)
4. Paste it in the text area below
5. Click "Download as .txt" to save the file`);
      
      toast({
        title: "Manual Conversion Required",
        description: "Please copy and paste your text content manually.",
        variant: "destructive",
      });
    }
  };

  const downloadTextFile = () => {
    if (!convertedText) return;
    
    const blob = new Blob([convertedText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedPdfFile ? 
      selectedPdfFile.name.replace('.pdf', '.txt') : 
      'converted-text.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "File Downloaded",
      description: "Your .txt file has been downloaded. You can now upload it for analysis.",
    });
  };

  const handleSubmit = () => {
    if (!formData.sourceText.trim()) {
      toast({
        title: "Text Required",
        description: "Please enter some text to analyze.",
        variant: "destructive",
      });
      return;
    }

    if (formData.sourceText.trim().length < 50) {
      toast({
        title: "Text Too Short",
        description: "Please enter at least 50 characters for meaningful analysis.",
        variant: "destructive",
      });
      return;
    }

    analyzeMutation.mutate({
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
    setSelectedPoem(poem);
    setFormData({
      title: poem.title,
      author: poem.author,
      sourceText: poem.lines.join('\n'),
    });
  };

  const handleAnalyzeSelectedPoem = () => {
    if (!selectedPoem) return;
    analyzePoemMutation.mutate(selectedPoem);
  };

  return (
    <section id="analyze" className="py-16 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Analysis Input Card */}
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
              <TabsList className="grid w-full grid-cols-3 mb-8">
                <TabsTrigger value="text" className="flex items-center gap-2">
                  <Edit className="h-4 w-4" />
                  Direct Text
                </TabsTrigger>
                <TabsTrigger value="upload" className="flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  Upload File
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
                    placeholder="Paste your text here for analysis. This could be a poem, short story excerpt, or any literary text you'd like to explore..."
                    className="h-48 font-garamond text-base leading-relaxed resize-none"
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

              <TabsContent value="upload" className="space-y-6">
                {/* Quick Test */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h3 className="font-semibold text-green-800 mb-2">Quick Test</h3>
                  <p className="text-sm text-green-700 mb-3">
                    Test the system with sample Romeo and Juliet text.
                  </p>
                  <Button
                    onClick={() => {
                      const sampleText = `ACT I
SCENE I. Verona. A public place.

Enter SAMPSON and GREGORY, of the house of Capulet, armed with swords and bucklers

SAMPSON
Gregory, o' my word, we'll not carry coals.

GREGORY
No, for then we should be colliers.

SAMPSON
I mean, an we be in choler, we'll draw.

GREGORY
Ay, while you live, draw your neck out o' the collar.

SAMPSON
I strike quickly, being moved.

GREGORY
But thou art not quickly moved to strike.

SAMPSON
A dog of the house of Montague moves me.

GREGORY
To move is to stir; and to be valiant is to stand:
therefore, if thou art moved, thou dost run away.

SAMPSON
A pox on both your houses! They have made worms' meat of me: I have it,
and soundly too: your houses!

Enter BENVOLIO

BENVOLIO
Part, fools!
Put up your swords; you know not what you do.

Beats down their swords

Enter TYBALT

TYBALT
What, art thou drawn among these heartless hinds?
Turn thee, Benvolio, look upon thy death.

BENVOLIO
I do but keep the peace: put up thy sword,
Or manage it to part these men with me.

TYBALT
What, drawn, and talk of peace! I hate the word,
As I hate hell, all Montagues, and thee:
Have at thee, coward!

They fight

Enter, several of both houses, who join the fray; then enter Citizens, with clubs and partisans

First Citizen
Clubs, bills, and partisans! strike! beat them down!

Citizens
Down with the Capulets! down with the Montagues!

Enter CAPULET in his gown, and LADY CAPULET

CAPULET
What noise is this? Give me my long sword, ho!

LADY CAPULET
A crutch, a crutch! why call you for a sword?

CAPULET
My sword, I say! Old Montague is come,
And flourishes his blade in spite of me.

Enter MONTAGUE and LADY MONTAGUE

MONTAGUE
Thou villain Capulet,--Hold me not, let me go.

LADY MONTAGUE
Thou shalt not stir a foot to seek a foe.

Enter PRINCE, with Attendants

PRINCE
Rebellious subjects, enemies to peace,
Profaners of this neighbour-stained steel,--
Will they not hear? What, ho! you men, you beasts,
That quench the fire of your pernicious rage
With purple fountains issuing from your veins,
On pain of torture, from those bloody hands
Throw your mistemper'd weapons to the ground,
And hear the sentence of your moved prince.
Three civil brawls, bred of an airy word,
By thee, old Capulet, and Montague,
Have thrice disturb'd the quiet of our streets,
And made Verona's ancient citizens
Cast by their grave beseeming ornaments,
To wield old partisans, in hands as old,
Canker'd with peace, to part your canker'd hate:
If ever you disturb our streets again,
Your lives shall pay the forfeit of the peace.`;
                      
                      // Create a blob and trigger download
                      const blob = new Blob([sampleText], { type: 'text/plain' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'romeo-and-juliet-sample.txt';
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                      
                      toast({
                        title: "Sample Text Downloaded",
                        description: "Upload this file to test the analysis system.",
                      });
                    }}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    Download Sample Romeo & Juliet Text
                  </Button>
                </div>

                {/* PDF Converter Section */}
                {showConverter && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 space-y-4">
                    <h3 className="font-semibold text-blue-800">PDF to Text Converter</h3>
                    <div className="space-y-4">
                      <div className="bg-white p-4 rounded border">
                        <h4 className="font-medium text-blue-800 mb-2">Option 1: Upload PDF File</h4>
                        <Input
                          type="file"
                          accept=".pdf,.txt"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              setSelectedPdfFile(file);
                              handlePdfConvert(file);
                            }
                          }}
                          className="mb-2"
                        />
                        <p className="text-xs text-blue-600">Upload your PDF or problem .txt file to get conversion instructions</p>
                      </div>
                      
                      
                      
                      {convertedText && (
                        <div className="space-y-3">
                          <Button
                            onClick={downloadTextFile}
                            className="w-full bg-blue-600 hover:bg-blue-700"
                          >
                            Download Clean .txt File
                          </Button>
                          
                          <div className="bg-green-100 p-3 rounded">
                            <p className="text-sm text-green-800 font-medium">
                              Next: Upload the downloaded .txt file using the file uploader below
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Regular File Upload */}
                <div>
                  <Label className="text-sm font-semibold text-primary mb-2">
                    Upload Text File for Analysis
                  </Label>
                  <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center">
                    <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                    <div className="space-y-2">
                      <p className="text-sm font-medium">
                        Upload a text file for analysis
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Supported formats: .txt, .md, .rtf, .csv, .json (Max 5MB)
                      </p>
                      <p className="text-xs text-blue-600 font-medium">
                        For PDF files, use the converter tool above to create a .txt file
                      </p>
                    </div>
                    <Input
                      type="file"
                      accept=".txt,.md,.rtf,.csv,.json"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setSelectedFile(file);
                        }
                      }}
                      className="mt-4"
                    />
                  </div>
                  {selectedFile && (
                    <div className="bg-muted p-3 rounded-lg space-y-2">
                      <p className="text-sm font-medium">Selected file:</p>
                      <p className="text-xs text-muted-foreground">{selectedFile.name}</p>
                      <Button
                        onClick={async () => {
                          const formData = new FormData();
                          formData.append('textFile', selectedFile);
                          
                          try {
                            const response = await fetch('/api/debug-upload', {
                              method: 'POST',
                              body: formData,
                            });
                            
                            const result = await response.json();
                            console.log('Debug result:', result);
                            
                            if (result.success) {
                              toast({
                                title: "File Debug Success",
                                description: `File extracted: ${result.fileInfo.textLength} characters`,
                              });
                            } else {
                              toast({
                                title: "Debug Failed",
                                description: result.error,
                                variant: "destructive",
                              });
                            }
                          } catch (error) {
                            console.error('Debug error:', error);
                            toast({
                              title: "Debug Error",
                              description: error instanceof Error ? error.message : 'Unknown error',
                              variant: "destructive",
                            });
                          }
                        }}
                        variant="outline"
                        size="sm"
                        className="w-full"
                      >
                        Test File Upload (Debug)
                      </Button>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="fileTitle" className="text-sm font-semibold text-primary mb-2">
                      Title (Optional)
                    </Label>
                    <Input
                      id="fileTitle"
                      placeholder="e.g., Chapter 1"
                      value={formData.title}
                      onChange={(e) =>
                        setFormData({ ...formData, title: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <Label htmlFor="fileAuthor" className="text-sm font-semibold text-primary mb-2">
                      Author (Optional)
                    </Label>
                    <Input
                      id="fileAuthor"
                      placeholder="e.g., Jane Austen"
                      value={formData.author}
                      onChange={(e) =>
                        setFormData({ ...formData, author: e.target.value })
                      }
                    />
                  </div>
                </div>
                
                {selectedFile && (
                  <Button 
                    onClick={() => {
                      uploadFileMutation.mutate({
                        file: selectedFile,
                        title: formData.title,
                        author: formData.author,
                        customThemes: customThemes.length > 0 ? customThemes : undefined
                      });
                    }}
                    disabled={uploadFileMutation.isPending}
                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-4 text-[20px] font-bold"
                  >
                    {uploadFileMutation.isPending ? (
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
                )}
                
              </TabsContent>

              <TabsContent value="search" className="space-y-6">
                <div>
                  <Label className="text-sm font-semibold text-primary mb-2">
                    Search Poems from PoetryDB
                  </Label>
                  <div className="relative">
                    <Input
                      placeholder="Search by author, title, or keywords (e.g., Shakespeare, sonnet, love)..."
                      className="pr-12"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSearchPoems()}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1/2 transform -translate-y-1/2"
                      onClick={handleSearchPoems}
                      disabled={isSearching}
                    >
                      {isSearching ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Search className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Search Results */}
                {searchResults.length > 0 && (
                  <div className="space-y-3">
                    <Label className="text-sm font-semibold text-primary">
                      Search Results ({searchResults.length} poems found)
                    </Label>
                    <div className="max-h-96 overflow-y-auto space-y-3">
                      {searchResults.map((poem, index) => (
                        <Card 
                          key={index} 
                          className={`cursor-pointer transition-all hover:shadow-md ${
                            selectedPoem?.title === poem.title && selectedPoem?.author === poem.author
                              ? 'ring-2 ring-accent bg-blue-50' 
                              : 'hover:bg-gray-50'
                          }`}
                          onClick={() => handleSelectPoem(poem)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h4 className="font-semibold text-primary mb-1">
                                  {poem.title}
                                </h4>
                                <p className="text-sm text-secondary mb-2">
                                  by {poem.author}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {poem.linecount} lines
                                </p>
                              </div>
                              <Search className="h-5 w-5 text-accent flex-shrink-0 ml-3" />
                            </div>
                            
                            {/* Preview of first few lines */}
                            {poem.lines.length > 0 && (
                              <div className="mt-3 pt-3 border-t border-gray-200">
                                <p className="text-sm text-secondary italic font-garamond">
                                  {poem.lines.slice(0, 2).join(' / ')}
                                  {poem.lines.length > 2 && '...'}
                                </p>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}

                {/* Selected Poem Preview */}
                {selectedPoem && (
                  <div className="space-y-3">
                    <Label className="text-sm font-semibold text-primary">
                      Selected Poem
                    </Label>
                    <Card className="bg-blue-50 border-blue-200">
                      <CardContent className="p-4">
                        <h4 className="font-semibold text-primary mb-1">
                          "{selectedPoem.title}"
                        </h4>
                        <p className="text-sm text-secondary mb-3">
                          by {selectedPoem.author}
                        </p>
                        <div className="max-h-32 overflow-y-auto">
                          <p className="text-sm font-garamond leading-relaxed whitespace-pre-line">
                            {selectedPoem.lines.slice(0, 8).join('\n')}
                            {selectedPoem.lines.length > 8 && '\n...'}
                          </p>
                        </div>
                        <Button
                          onClick={handleAnalyzeSelectedPoem}
                          disabled={analyzePoemMutation.isPending}
                          className="w-full mt-4 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-4 text-[20px] font-bold"
                        >
                          {analyzePoemMutation.isPending ? (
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
                  </div>
                )}

                {searchQuery && searchResults.length === 0 && !isSearching && (
                  <div className="text-center py-8">
                    <Search className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-secondary">
                      No poems found. Try searching for popular authors like Shakespeare, 
                      Dickinson, or Frost.
                    </p>
                  </div>
                )}
              </TabsContent>
            </Tabs>

            {/* Custom Themes Section */}
            <div className="space-y-4 mt-6">
              <Label className="text-sm font-semibold text-primary">
                Custom Themes (Optional)
              </Label>
              <p className="text-sm text-secondary">
                Add specific themes you'd like the analysis to focus on
              </p>
              
              <div className="flex gap-2">
                <Input
                  placeholder="Enter a theme (e.g., Love, Death, Nature)"
                  value={newTheme}
                  onChange={(e) => setNewTheme(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addCustomTheme()}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={addCustomTheme}
                  disabled={!newTheme.trim()}
                >
                  Add
                </Button>
              </div>
              
              {customThemes.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {customThemes.map((theme, index) => (
                    <div
                      key={index}
                      className="bg-accent/20 text-accent px-3 py-1 rounded-full text-sm flex items-center gap-2"
                    >
                      {theme}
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

            <Button
              onClick={handleSubmit}
              disabled={analyzeMutation.isPending}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white py-4 mt-6 text-[20px] font-bold"
            >
              {analyzeMutation.isPending ? (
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
