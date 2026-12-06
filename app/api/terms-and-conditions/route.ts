import { NextResponse } from "next/server";
import { serverLogger } from "@/lib/serverLogger";
import getConfig from "@/app/utils/config";
import { getLegalPolicyCms } from "@/lib/cms/load-legal-policy";

interface PolicySection {
  id: number;
  heading: string;
  content: string;
  order?: number;
  subsections?: PolicySubsection[];
}

interface PolicySubsection {
  id: number;
  heading: string;
  content: string;
  order?: number;
}

interface TermsAndConditions {
  id: number;
  title: string;
  lastUpdated: string;
  introduction: string;
  sections: PolicySection[];
}

interface StrapiResponse<T> {
  data: T[] | T; // Can be array or single object
  meta?: {
    pagination?: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
}

/**
 * Fetch Terms and Conditions from Strapi
 * Returns the terms and conditions content with sections and subsections
 */
export async function GET(req: Request) {
  try {
    const locale =
      new URL(req.url).searchParams.get("locale")?.trim().toLowerCase() || "en";
    const cmsPolicy = await getLegalPolicyCms("terms", locale);
    if (cmsPolicy) {
      const response = NextResponse.json(cmsPolicy);
      response.headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
      response.headers.set("Pragma", "no-cache");
      response.headers.set("Expires", "0");
      return response;
    }

    const strapiUrl = getConfig().STRAPI_URL;
    
    if (!strapiUrl) {
      await serverLogger.error(
        "[Terms and Conditions API] Strapi URL is not configured",
        new Error("STRAPI_URL is not set")
      );
      return NextResponse.json(
        { 
          error: "Strapi URL is not configured",
          ...(process.env.NODE_ENV === "development" && { 
            details: "Please set STRAPI_URL in your configuration" 
          })
        },
        { status: 500 }
      );
    }

    // Try to fetch with populate for sections, but fallback to simple query if populate fails
    // First try with the nested populate for sections (Strapi v5 syntax)
    let strapiApiUrl = `${strapiUrl}/api/terms-and-conditions?populate[policy_sections][populate][policy_subsections]=*&filters[publishedAt][$notNull]=true`;

    let policyRes: Response | null = null;
    let fetchError: Error | null = null;

    try {
      // Fetch terms and conditions with populate
      policyRes = await fetch(
        strapiApiUrl,
        {
          cache: "no-store", // Always fetch fresh data from Strapi
          headers: {
            "Content-Type": "application/json",
          },
          signal: AbortSignal.timeout(10000), // 10 second timeout
        }
      );
      
      // If populate fails with 400 (invalid key), try with alternative populate syntax
      if (policyRes.status === 400) {
        const errorText = await policyRes.text().catch(() => "");
        
        // Try with Strapi v4 style populate
        strapiApiUrl = `${strapiUrl}/api/terms-and-conditions?populate[policy_sections][populate]=policy_subsections&filters[publishedAt][$notNull]=true`;
        
        policyRes = await fetch(
          strapiApiUrl,
          {
            cache: "no-store",
            headers: {
              "Content-Type": "application/json",
            },
            signal: AbortSignal.timeout(10000),
          }
        );
        
        // If that also fails, try with populate=*
        if (policyRes.status === 400) {
          strapiApiUrl = `${strapiUrl}/api/terms-and-conditions?populate=*&filters[publishedAt][$notNull]=true`;
          
          policyRes = await fetch(
            strapiApiUrl,
            {
              cache: "no-store",
              headers: {
                "Content-Type": "application/json",
              },
              signal: AbortSignal.timeout(10000),
            }
          );
        }
        
        // If that also fails, try without populate
        if (policyRes.status === 400) {
          strapiApiUrl = `${strapiUrl}/api/terms-and-conditions?filters[publishedAt][$notNull]=true`;
          
          policyRes = await fetch(
            strapiApiUrl,
            {
              cache: "no-store",
              headers: {
                "Content-Type": "application/json",
              },
              signal: AbortSignal.timeout(10000),
            }
          );
        }
      }
    } catch (error) {
      fetchError = error instanceof Error ? error : new Error(String(error));
      await serverLogger.error(
        "[Terms and Conditions API] Network error fetching policy from Strapi",
        fetchError,
        { strapiUrl }
      );
    }

    if (!policyRes) {
      return NextResponse.json(
        { 
          error: "Failed to connect to Strapi",
          ...(process.env.NODE_ENV === "development" && { 
            details: fetchError?.message || "Network error or timeout occurred",
            strapiUrl: strapiUrl
          })
        },
        { status: 500 }
      );
    }

    if (!policyRes.ok) {
      const errorText = await policyRes.text().catch(() => "Unable to read error response");
      await serverLogger.error(
        "[Terms and Conditions API] Strapi returned error status",
        new Error(`Strapi returned status ${policyRes.status}: ${errorText}`),
        { 
          status: policyRes.status,
          statusText: policyRes.statusText,
          strapiUrl 
        }
      );
      
      return NextResponse.json(
        { 
          error: "Failed to fetch terms and conditions from Strapi",
          ...(process.env.NODE_ENV === "development" && { 
            details: `Strapi returned status ${policyRes.status}: ${errorText}`,
            status: policyRes.status,
            statusText: policyRes.statusText
          })
        },
        { status: 500 }
      );
    }

    let policyData: StrapiResponse<any>;
    try {
      policyData = await policyRes.json();
    } catch (jsonError) {
      const error = jsonError instanceof Error ? jsonError : new Error(String(jsonError));
      await serverLogger.error(
        "[Terms and Conditions API] Failed to parse JSON response from Strapi",
        error,
        { strapiUrl }
      );
      
      return NextResponse.json(
        { 
          error: "Invalid response from Strapi",
          ...(process.env.NODE_ENV === "development" && { 
            details: error.message || "Failed to parse JSON response"
          })
        },
        { status: 500 }
      );
    }
    
    // Handle both array and single object responses from Strapi
    let item: any;
    if (Array.isArray(policyData.data)) {
      if (policyData.data.length === 0) {
        await serverLogger.warn(
          "[Terms and Conditions API] Terms and conditions not found in Strapi",
          { strapiUrl }
        );    
        return NextResponse.json(
          { error: "Terms and conditions not found" },
          { status: 404 }
        );
      }
      // Process the first policy (there should only be one)
      item = policyData.data[0];
    } else if (policyData.data) {
      // Single object response
      item = policyData.data;
    } else {
      await serverLogger.warn(
        "[Terms and Conditions API] Terms and conditions not found in Strapi",
        { strapiUrl }
      );
      return NextResponse.json(
        { error: "Terms and conditions not found" },
        { status: 404 }
      );
    }
    // Handle both Strapi v4 (with attributes) and v5 (flat) formats
    const isFlat = !item.attributes && item.title !== undefined;
    const attrs = isFlat ? item : item.attributes || item;

    // Extract sections - check multiple possible locations in the response
    const sectionsData = 
      attrs.policy_sections?.data || 
      attrs.policy_sections || 
      attrs.sections?.data ||
      attrs.sections ||
      item.policy_sections?.data || 
      item.policy_sections ||
      item.sections?.data ||
      item.sections ||
      [];


    const sections: PolicySection[] = Array.isArray(sectionsData)
      ? sectionsData.map((section: any) => {
          const sectionIsFlat = !section.attributes && section.heading !== undefined;
          const sectionAttrs = sectionIsFlat ? section : section.attributes || section;

          // Extract subsections
          const subsectionsData = 
            sectionAttrs.policy_subsections?.data || 
            sectionAttrs.policy_subsections || 
            section.policy_subsections?.data || 
            section.policy_subsections || 
            [];

          const subsections: PolicySubsection[] = Array.isArray(subsectionsData)
            ? subsectionsData.map((subsection: any) => {
                const subsectionIsFlat = !subsection.attributes && subsection.heading !== undefined;
                const subsectionAttrs = subsectionIsFlat ? subsection : subsection.attributes || subsection;

                return {
                  id: subsection.id || subsection.documentId || 0,
                  heading: subsectionAttrs.heading || subsection.heading || "",
                  content: subsectionAttrs.content || subsection.content || "",
                  order: subsectionAttrs.order ?? subsection.order ?? 999,
                };
              })
            : [];

          // Sort subsections by order
          subsections.sort((a, b) => (a.order || 999) - (b.order || 999));

          return {
            id: section.id || section.documentId || 0,
            heading: sectionAttrs.heading || section.heading || "",
            content: sectionAttrs.content || section.content || "",
            order: sectionAttrs.order ?? section.order ?? 999,
            subsections: subsections.length > 0 ? subsections : undefined,
          };
        })
      : [];


    // Sort sections by order
    sections.sort((a, b) => (a.order || 999) - (b.order || 999));

    // Handle content fields - could be plain text or rich text (HTML)
    let introduction = attrs.introduction || item.introduction || "";
    if (typeof introduction === "object" && introduction !== null) {
      if (introduction.text) {
        introduction = introduction.text;
      } else if (introduction.html) {
        introduction = introduction.html;
      } else if (Array.isArray(introduction)) {
        introduction = introduction.map((block: any) => {
          if (typeof block === "string") return block;
          if (block.text) return block.text;
          if (block.children) {
            return block.children.map((child: any) => child.text || "").join("");
          }
          return "";
        }).join("\n");
      } else {
        introduction = JSON.stringify(introduction);
      }
    }

    // Process section and subsection content similarly
    sections.forEach((section) => {
      if (typeof section.content === "object" && section.content !== null) {
        const content = section.content as any;
        if (content.text) {
          section.content = content.text;
        } else if (content.html) {
          section.content = content.html;
        } else {
          section.content = JSON.stringify(content);
        }
      }

      if (section.subsections) {
        section.subsections.forEach((subsection) => {
          if (typeof subsection.content === "object" && subsection.content !== null) {
            const content = subsection.content as any;
            if (content.text) {
              subsection.content = content.text;
            } else if (content.html) {
              subsection.content = content.html;
            } else {
              subsection.content = JSON.stringify(content);
            }
          }
        });
      }
    });

    const policy: TermsAndConditions = {
      id: item.id || item.documentId || 0,
      title: attrs.title || item.title || "Terms and Conditions",
      lastUpdated: attrs.lastUpdated || item.lastUpdated || attrs.updatedAt || item.updatedAt || "",
      introduction: String(introduction),
      sections,
    };


    // Return response with no-cache headers to ensure fresh data
    const nextResponse = NextResponse.json(policy);
    nextResponse.headers.set(
      "Cache-Control",
      "no-cache, no-store, must-revalidate"
    );
    nextResponse.headers.set("Pragma", "no-cache");
    nextResponse.headers.set("Expires", "0");
    
    return nextResponse;
  } catch (error: any) {
    await serverLogger.error("[Terms and Conditions API] Unexpected error", error);
    return NextResponse.json(
      { 
        error: "Failed to fetch terms and conditions",
        ...(process.env.NODE_ENV === "development" && { details: error.message })
      },
      { status: 500 }
    );
  }
}

