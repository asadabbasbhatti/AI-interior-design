"use client";

import { useState, useEffect } from 'react';
import { useUser } from '@clerk/nextjs';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Wand2, LogIn, Download, Save, Trash2, History } from "lucide-react";
import Link from 'next/link';
import Navbar from "@/components/Navbar";
import { saveDesign, getSavedDesigns, deleteDesign } from '@/lib/localStorage';

export default function Home() {
  const [roomType, setRoomType] = useState('living-room');
  const [designStyle, setDesignStyle] = useState('modern');
  const [colorScheme, setColorScheme] = useState('neutral');
  const [description, setDescription] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState(null);
  const [savedDesigns, setSavedDesigns] = useState([]);
  const [showSavedDesigns, setShowSavedDesigns] = useState(false);

  // Load saved designs on component mount
  useEffect(() => {
    setSavedDesigns(getSavedDesigns());
  }, []);

  const roomTypes = [
    { value: 'living-room', label: 'Living Room' },
    { value: 'bedroom', label: 'Bedroom' },
    { value: 'kitchen', label: 'Kitchen' },
    { value: 'bathroom', label: 'Bathroom' },
    { value: 'home-office', label: 'Home Office' },
  ];

  const designStyles = [
    { value: 'modern', label: 'Modern' },
    { value: 'minimalist', label: 'Minimalist' },
    { value: 'industrial', label: 'Industrial' },
    { value: 'scandinavian', label: 'Scandinavian' },
    { value: 'bohemian', label: 'Bohemian' },
  ];

  const colorSchemes = [
    { value: 'neutral', label: 'Neutral' },
    { value: 'warm', label: 'Warm' },
    { value: 'cool', label: 'Cool' },
    { value: 'earthy', label: 'Earthy' },
    { value: 'vibrant', label: 'Vibrant' },
  ];

  const handleGenerate = async () => {
    if (!description) {
      alert('Please enter a description');
      return;
    }
    
    console.log('Starting image generation with:', { description, roomType, designStyle });
    setIsGenerating(true);
    
    try {
      console.log('Sending request to /api/generate');
      const apiUrl = '/api/generate';
      console.log('API URL:', apiUrl);
      
      const requestBody = {
        prompt: description,
        roomType,
        style: designStyle
      };
      
      console.log('Request body:', JSON.stringify(requestBody, null, 2));
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'same-origin',
        body: JSON.stringify(requestBody)
      });

      console.log('Received response status:', response.status);
      
      // First get the response as text
      const responseText = await response.text();
      console.log('Raw response text:', responseText.substring(0, 200) + (responseText.length > 200 ? '...' : ''));
      
      let data;
      try {
        // Try to parse as JSON only if there's content
        data = responseText ? JSON.parse(responseText) : {};
        console.log('Parsed response data:', data);
      } catch (e) {
        console.error('Failed to parse JSON response. Response was:', responseText);
        throw new Error(`Invalid response from server: ${e.message}`);
      }
      
      if (!response.ok) {
        const errorMsg = data?.error || data?.message || `Request failed with status ${response.status}`;
        console.error('API Error:', { 
          status: response.status, 
          statusText: response.statusText,
          error: errorMsg,
          response: data
        });
        throw new Error(errorMsg);
      }

      if (data?.image) {
        console.log('Received image data, length:', data.image.length);
        // Ensure the image data is in the correct format
        const imageData = data.image.startsWith('data:image/') 
          ? data.image 
          : `data:image/png;base64,${data.image}`;
        setGeneratedImage(imageData);
      } else {
        console.error('No image data in response. Full response:', data);
        throw new Error('No image data received from server');
      }
    } catch (error) {
      console.error('❌ Error in handleGenerate:', {
        name: error.name,
        message: error.message,
        stack: error.stack,
        description,
        roomType,
        designStyle
      });
      
      // More user-friendly error message
      let errorMessage = error.message || 'Failed to generate design';
      
      // Add more context to common errors
      if (error.message.includes('Failed to fetch')) {
        errorMessage = 'Failed to connect to the server. Please check your internet connection.';
      } else if (error.message.includes('500')) {
        errorMessage = 'Server error. Please try again later or contact support.';
      } else if (error.message.includes('401') || error.message.includes('403')) {
        errorMessage = 'Authentication failed. Please sign in again.';
      } else if (error.message.includes('Invalid response')) {
        errorMessage = 'Received an invalid response from the server.';
      }
      
      alert(`Error: ${errorMessage}\n\nCheck the browser console (F12) for more details.`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    if (!generatedImage) return;
    
    try {
      const response = await fetch(generatedImage);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `design-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (error) {
      console.error('Error downloading image:', error);
      alert('Failed to download image. Please try again.');
    }
  };

  const handleSave = async () => {
    if (!generatedImage) return;
    
    try {
      const design = {
        roomType,
        designStyle,
        colorScheme,
        description,
        image: generatedImage,
        createdAt: new Date().toISOString()
      };
      
      saveDesign(design);
      setSavedDesigns(getSavedDesigns());
      alert('Design saved successfully!');
    } catch (error) {
      console.error('Error saving design:', error);
      alert('Failed to save design. Please try again.');
    }
  };

  const handleDeleteDesign = (id) => {
    if (window.confirm('Are you sure you want to delete this design?')) {
      deleteDesign(id);
      setSavedDesigns(getSavedDesigns());
    }
  };

  const loadDesign = (design) => {
    setRoomType(design.roomType);
    setDesignStyle(design.designStyle);
    setColorScheme(design.colorScheme);
    setDescription(design.description);
    setGeneratedImage(design.image);
    setShowSavedDesigns(false);
  };

  const { isSignedIn } = useUser();

  if (!isSignedIn) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center bg-gray-50 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md w-full space-y-8 text-center">
            <Wand2 className="mx-auto h-16 w-16 text-indigo-600" />
            <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
              Welcome to AI Interior Design
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Sign in to start creating beautiful interior designs with AI
            </p>
            <div className="mt-8 flex justify-center space-x-4">
              <Button asChild>
                <Link href="/sign-in" className="flex items-center">
                  <LogIn className="mr-2 h-4 w-4" />
                  Sign in
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/sign-up">
                  Sign up
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 bg-gradient-to-b from-gray-50 to-gray-100 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">AI Interior Design Generator</h1>
            <p className="text-xl text-gray-600">Transform your space with AI-powered interior design ideas</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Design Controls */}
            <div className="md:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle>Design Preferences</CardTitle>
                  <CardDescription>Customize your design requirements</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Room Type</label>
                    <Select value={roomType} onValueChange={setRoomType}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select room type" />
                      </SelectTrigger>
                      <SelectContent>
                        {roomTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Design Style</label>
                    <Select value={designStyle} onValueChange={setDesignStyle}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select design style" />
                      </SelectTrigger>
                      <SelectContent>
                        {designStyles.map((style) => (
                          <SelectItem key={style.value} value={style.value}>
                            {style.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Color Scheme</label>
                    <Select value={colorScheme} onValueChange={setColorScheme}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select color scheme" />
                      </SelectTrigger>
                      <SelectContent>
                        {colorSchemes.map((scheme) => (
                          <SelectItem key={scheme.value} value={scheme.value}>
                            {scheme.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      Additional Details
                      <span className="text-xs text-gray-500 ml-1">(optional)</span>
                    </label>
                    <textarea
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent min-h-[100px]"
                      placeholder="E.g., 'I love plants and natural light', 'Need space for a home office', etc."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>

                  <Button 
                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                    onClick={handleGenerate}
                    disabled={isGenerating}
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Wand2 className="mr-2 h-4 w-4" />
                        Generate Design
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Preview Area */}
            <div className="md:col-span-2">
              <Card className="h-full">
                <CardHeader className="flex flex-row justify-between items-center">
                  <div>
                    <CardTitle>Your Design Preview</CardTitle>
                    <CardDescription>Your AI-generated interior design will appear here</CardDescription>
                  </div>
                </CardHeader>
                
                {showSavedDesigns && (
                  <div className="px-6 pb-4">
                    <h3 className="text-lg font-medium mb-3">Saved Designs</h3>
                    {savedDesigns.length === 0 ? (
                      <p className="text-sm text-gray-500">No saved designs yet.</p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {savedDesigns.map((design) => (
                          <div key={design.id} className="relative group">
                            <img
                              src={design.image}
                              alt="Saved design"
                              className="w-full h-24 object-cover rounded-md cursor-pointer hover:opacity-80 transition-opacity"
                              onClick={() => loadDesign(design)}
                            />
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteDesign(design.id);
                              }}
                              className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                              title="Delete design"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <CardContent className="flex items-center justify-center min-h-[400px] bg-gray-50 rounded-lg">
                  {isGenerating ? (
                    <div className="flex flex-col items-center justify-center space-y-4">
                      <Loader2 className="h-12 w-12 text-gray-400 animate-spin" />
                      <p className="text-gray-500">Creating your design...</p>
                    </div>
                  ) : generatedImage ? (
                    <div className="relative w-full h-full">
                      <img
                        src={generatedImage}
                        alt="Generated interior design"
                        className="rounded-lg object-cover w-full h-auto max-h-[500px]"
                      />
                      <div className="absolute bottom-4 right-4 bg-white/80 backdrop-blur-sm px-3 py-1.5 rounded-full text-sm font-medium shadow-sm">
                        AI-Generated Design
                      </div>
                    </div>
                  ) : (
                    <div className="text-center p-8">
                      <Wand2 className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-1">No design generated yet</h3>
                      <p className="text-gray-500">Adjust your preferences and click "Generate Design" to get started.</p>
                    </div>
                  )}
                </CardContent>
                {generatedImage && (
                  <CardFooter className="flex justify-end gap-2">
                    <div className="flex gap-2">
                <Button variant="outline" onClick={handleSave}>
                  <Save className="mr-2 h-4 w-4" />
                  Save Design
                </Button>
                <Button variant="outline" onClick={() => setShowSavedDesigns(!showSavedDesigns)}>
                  <History className="mr-2 h-4 w-4" />
                  {showSavedDesigns ? 'Hide Saved' : 'View Saved'}
                </Button>
                <Button onClick={handleDownload}>
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
              </div>
                  </CardFooter>
                )}
              </Card>
            </div>
          </div>

          <div className="mt-12 text-center text-sm text-gray-500">
            <p>AI-generated designs are for inspiration only. Results may vary based on your inputs.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
