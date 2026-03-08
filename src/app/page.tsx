import Link from "next/link";
import { Box, ArrowRight, Sparkles, Globe, Zap } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-white">
      <header className="max-w-7xl mx-auto px-4 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Box className="h-8 w-8 text-primary-400" />
          <span className="font-bold text-xl">3D Generator</span>
        </div>
        <Link
          href="/login"
          className="px-4 py-2 bg-primary-600 rounded-md hover:bg-primary-700 transition-colors font-medium text-sm"
        >
          Sign In
        </Link>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-20">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-5xl font-bold mb-6 bg-gradient-to-r from-primary-400 to-blue-400 bg-clip-text text-transparent">
            Generate 3D Assets for Your Website
          </h1>
          <p className="text-xl text-gray-300 mb-10">
            Transform text prompts or images into website-ready 3D models. Get
            GLB files, previews, and ready-to-use embed code in minutes.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors font-medium"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="mt-24 grid md:grid-cols-3 gap-8">
          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <div className="w-12 h-12 bg-primary-600/20 rounded-lg flex items-center justify-center mb-4">
              <Sparkles className="h-6 w-6 text-primary-400" />
            </div>
            <h3 className="text-lg font-semibold mb-2">AI-Powered</h3>
            <p className="text-gray-400 text-sm">
              Describe what you want and our AI generates a 3D model. Supports
              multiple styles including realistic, abstract, low-poly, and more.
            </p>
          </div>

          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <div className="w-12 h-12 bg-primary-600/20 rounded-lg flex items-center justify-center mb-4">
              <Globe className="h-6 w-6 text-primary-400" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Web-Ready</h3>
            <p className="text-gray-400 text-sm">
              Models are automatically optimized for web use. Get GLB files with
              size and polygon checks, plus ready-to-use Three.js embed code.
            </p>
          </div>

          <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-6">
            <div className="w-12 h-12 bg-primary-600/20 rounded-lg flex items-center justify-center mb-4">
              <Zap className="h-6 w-6 text-primary-400" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Telegram Bot</h3>
            <p className="text-gray-400 text-sm">
              Generate 3D assets directly from Telegram. Send a prompt, choose a
              style, and receive your model with download links and embed code.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
