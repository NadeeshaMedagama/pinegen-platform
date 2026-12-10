'use client';

// Skeleton placeholder for smooth Hero loading transition
export default function HeroSkeleton() {
  return (
    <div className="animate-pulse">
      {/* Interactive Demo Section Skeleton */}
      <div className="relative min-h-[calc(100vh-20px)] bg-gradient-to-br from-gray-900 to-gray-800 py-20">
        <div className="container mx-auto px-4">
          
          {/* Video Demo Section Skeleton */}
          <div className="max-w-4xl mx-auto mb-16">
            <div className="h-8 bg-gray-700 rounded w-3/4 mx-auto mb-4"></div>
            <div className="h-6 bg-gray-600 rounded w-1/2 mx-auto mb-8"></div>
            
            {/* Video placeholder */}
            <div className="relative aspect-video bg-gray-700 rounded-lg flex items-center justify-center">
              <div className="text-gray-400 text-lg"></div>
            </div>
          </div>

          {/* Feature Cards Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-gray-800/50 rounded-lg p-6">
                <div className="w-[180px] h-[180px] bg-gray-700 rounded-lg mx-auto mb-4"></div>
                <div className="h-6 bg-gray-700 rounded w-3/4 mx-auto"></div>
              </div>
            ))}
          </div>

          {/* Interactive Form Skeleton */}
          <div className="max-w-2xl mx-auto mb-16">
            <div className="bg-gray-800/50 rounded-lg p-8">
              <div className="h-12 bg-gray-700 rounded mb-4"></div>
              <div className="h-10 bg-gray-700 rounded"></div>
            </div>
          </div>

          {/* Chart Preview Skeleton */}
          <div className="max-w-4xl mx-auto">
            <div className="bg-gray-800/50 rounded-lg p-8">
              <div className="h-64 bg-gray-700 rounded flex items-center justify-center">
                <div className="text-gray-400"></div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Pricing Section Skeleton */}
      <div className="bg-gray-900 py-20">
        <div className="container mx-auto px-4">
          <div className="h-8 bg-gray-700 rounded w-1/2 mx-auto mb-4"></div>
          <div className="h-6 bg-gray-600 rounded w-1/3 mx-auto mb-12"></div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-gray-800/50 rounded-lg p-8">
                <div className="h-6 bg-gray-700 rounded w-1/2 mx-auto mb-4"></div>
                <div className="h-12 bg-gray-700 rounded w-3/4 mx-auto mb-6"></div>
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((j) => (
                    <div key={j} className="h-4 bg-gray-700 rounded w-full"></div>
                  ))}
                </div>
                <div className="h-12 bg-gray-700 rounded w-full mt-6"></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FAQ Section Skeleton */}
      <div className="bg-gray-800 py-20">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="h-8 bg-gray-700 rounded w-1/3 mx-auto mb-12"></div>
          
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="bg-gray-700/50 rounded-lg p-6">
                <div className="h-6 bg-gray-600 rounded w-3/4 mb-3"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-600 rounded w-full"></div>
                  <div className="h-4 bg-gray-600 rounded w-5/6"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
