import {
  ROUTES,
  buildRoute,
  DYNAMIC_ROUTES,
  routeHelpers,
  routeValidators,
} from "../routes";

describe("routes", () => {
  describe("ROUTES constant", () => {
    it("should have all public routes defined", () => {
      expect(ROUTES.HOME).toBe("/");
      expect(ROUTES.LOGIN).toBe("/login");
      expect(ROUTES.SIGNUP).toBe("/signup");
      expect(ROUTES.REGISTER).toBe("/register");
      expect(ROUTES.PRICING).toBe("/pricing");
      expect(ROUTES.BLOG).toBe("/blog");
      expect(ROUTES.RESOURCES).toBe("/resources");
      expect(ROUTES.MANUAL).toBe("/help-center/user-manual");
      expect(ROUTES.CONTACT).toBe("/help-center/contact-us");
    });

    it("should have all application routes defined", () => {
      expect(ROUTES.APP).toBe("/app");
      expect(ROUTES.GENERATE).toBe("/trial");
    });

    it("should have all information pages defined", () => {
      expect(ROUTES.PRIVACY).toBe("/privacy");
      expect(ROUTES.TERMS).toBe("/terms");
      expect(ROUTES.TERMS_OF_SERVICE).toBe("/terms-and-conditions");
      expect(ROUTES.REFUND).toBe("/refund");
      expect(ROUTES.About_Us).toBe("/about-us");
    });

    it("should have all payment routes defined", () => {
      expect(ROUTES.PAYMENT).toBe("/pricing");
      expect(ROUTES.PAYMENT_SUCCESS).toBe("/payment/success");
      expect(ROUTES.PAYMENT_FAILED).toBe("/payment-failed");
      expect(ROUTES.PADDLE_CHECKOUT).toBe("/paddle-checkout");
      expect(ROUTES.PAYMENT_RESULT).toBe("/payment-result");
      expect(ROUTES.PAYMENT_PAGE_SUCCESS).toBe("/payment/success");
    });

    it("should have all active geo routes defined", () => {
      expect(ROUTES.REGION.US).toBe("/us");
      expect(ROUTES.REGION.UK).toBe("/uk");
      expect(ROUTES.REGION.AU).toBe("/au");
      expect(ROUTES.REGION.SG).toBe("/sg");
      expect(ROUTES.REGION.GCC).toBe("/ar");
    });

    it("should have other routes defined", () => {
      expect(ROUTES.STATUS).toBe("/status");
      expect(ROUTES.LANDING).toBe("/landing");
      expect(ROUTES.ACTIVATE).toBe("/activate");
    });
  });

  describe("buildRoute", () => {
    it("should replace single parameter in route template", () => {
      const template = "/blog/[slug]";
      const params = { slug: "my-post" };
      const result = buildRoute(template, params);

      expect(result).toBe("/blog/my-post");
    });

    it("should handle route template without parameters", () => {
      const template = "/home";
      const params = {};
      const result = buildRoute(template, params);

      expect(result).toBe("/home");
    });

    it("should handle empty params object", () => {
      const template = "/blog/[slug]";
      const params = {};
      const result = buildRoute(template, params);

      expect(result).toBe("/blog/[slug]");
    });

    it("should handle special characters in parameter values", () => {
      const template = "/blog/[slug]";
      const params = { slug: "my-post-2024" };
      const result = buildRoute(template, params);

      expect(result).toBe("/blog/my-post-2024");
    });

    it("should handle URL-encoded characters", () => {
      const template = "/blog/[slug]";
      const params = { slug: "my%20post" };
      const result = buildRoute(template, params);

      expect(result).toBe("/blog/my%20post");
    });
  });

  describe("DYNAMIC_ROUTES", () => {
    it("should have BLOG_POST route template", () => {
      expect(DYNAMIC_ROUTES.BLOG_POST).toBe("/blog/[slug]");
    });
    it("should have RESOURCES_POST route template", () => {
      expect(DYNAMIC_ROUTES.RESOURCES_POST).toBe("/resources/[slug]");
    });
    it("should have RESOURCES_CATEGORY_POST route template", () => {
      expect(DYNAMIC_ROUTES.RESOURCES_CATEGORY_POST).toBe(
        "/resources/[category]/[slug]",
      );
    });
  });

  describe("routeHelpers", () => {
    describe("generateWithPrompt", () => {
      it("should generate route with encoded prompt", () => {
        const prompt = "create a moving average";
        const result = routeHelpers.generateWithPrompt(prompt);

        expect(result).toBe(`/trial?prompt=${encodeURIComponent(prompt)}`);
      });

      it("should handle special characters in prompt", () => {
        const prompt = "create a strategy with & symbols";
        const result = routeHelpers.generateWithPrompt(prompt);

        expect(result).toContain("trial?prompt=");
        expect(result).toContain(encodeURIComponent("&"));
      });

      it("should handle empty prompt", () => {
        const prompt = "";
        const result = routeHelpers.generateWithPrompt(prompt);

        expect(result).toBe("/trial?prompt=");
      });
    });

    describe("blogPost and resourcesPost", () => {
      it("should build resources post route with slug", () => {
        const slug = "my-blog-post";
        const result = routeHelpers.blogPost(slug);

        expect(result).toBe("/resources/my-blog-post");
      });

      it("should handle slug with special characters", () => {
        const slug = "my-blog-post-2024";
        const result = routeHelpers.blogPost(slug);

        expect(result).toBe("/resources/my-blog-post-2024");
      });

      it("resourcesPost should match blogPost", () => {
        const slug = "some-slug";
        expect(routeHelpers.resourcesPost(slug)).toBe(
          routeHelpers.blogPost(slug),
        );
        expect(routeHelpers.resourcesPost(slug)).toBe("/resources/some-slug");
      });

      it("should build category-based resources route", () => {
        const result = routeHelpers.resourcesPost(
          "some-slug",
          "pine-script-strategies",
        );
        expect(result).toBe("/resources/pine-script-strategies/some-slug");
      });
    });

    describe("loginRedirect", () => {
      it("should return login route without returnUrl", () => {
        const result = routeHelpers.loginRedirect();

        expect(result).toBe("/login");
      });

      it("should return login route with encoded returnUrl", () => {
        const returnUrl = "/app/dashboard";
        const result = routeHelpers.loginRedirect(returnUrl);

        expect(result).toBe(
          `/login?returnUrl=${encodeURIComponent(returnUrl)}`,
        );
      });

      it("should handle returnUrl with special characters", () => {
        const returnUrl = "/app/dashboard?tab=settings&id=123";
        const result = routeHelpers.loginRedirect(returnUrl);

        expect(result).toContain("login?returnUrl=");
        expect(result).toContain(encodeURIComponent(returnUrl));
      });
    });

    describe("signupRedirect", () => {
      it("should return signup route without returnUrl", () => {
        const result = routeHelpers.signupRedirect();

        expect(result).toBe("/signup");
      });

      it("should return signup route with encoded returnUrl", () => {
        const returnUrl = "/app/dashboard";
        const result = routeHelpers.signupRedirect(returnUrl);

        expect(result).toBe(
          `/signup?returnUrl=${encodeURIComponent(returnUrl)}`,
        );
      });

      it("should handle returnUrl with special characters", () => {
        const returnUrl = "/app/dashboard?tab=settings&id=123";
        const result = routeHelpers.signupRedirect(returnUrl);

        expect(result).toContain("signup?returnUrl=");
        expect(result).toContain(encodeURIComponent(returnUrl));
      });
    });
  });

  describe("routeValidators", () => {
    describe("isPublicRoute", () => {
      it("should return true for home route", () => {
        expect(routeValidators.isPublicRoute("/")).toBe(true);
      });

      it("should return true for login route", () => {
        expect(routeValidators.isPublicRoute("/login")).toBe(true);
      });

      it("should return true for signup route", () => {
        expect(routeValidators.isPublicRoute("/signup")).toBe(true);
      });

      it("should return true for pricing route", () => {
        expect(routeValidators.isPublicRoute("/pricing")).toBe(true);
      });

      it("should return true for blog route", () => {
        expect(routeValidators.isPublicRoute("/blog")).toBe(true);
      });

      it("should return true for blog post routes", () => {
        expect(routeValidators.isPublicRoute("/blog/my-post")).toBe(true);
        expect(routeValidators.isPublicRoute("/blog/another-post")).toBe(true);
      });

      it("should return true for resources routes", () => {
        expect(routeValidators.isPublicRoute("/resources")).toBe(true);
        expect(routeValidators.isPublicRoute("/resources/my-post")).toBe(true);
      });

      it("should return true for language routes", () => {
        expect(routeValidators.isPublicRoute("/ar")).toBe(true);
        expect(routeValidators.isPublicRoute("/pine-scripts-ai-ar")).toBe(false);
        expect(routeValidators.isPublicRoute("/ar/manual")).toBe(false);
        expect(routeValidators.isPublicRoute("/zh")).toBe(true);
        expect(routeValidators.isPublicRoute("/fr")).toBe(true);
      });

      it("should return false for app route", () => {
        expect(routeValidators.isPublicRoute("/app")).toBe(false);
      });

      it("should return false for generate route", () => {
        expect(routeValidators.isPublicRoute("/trial")).toBe(false);
      });
    });

    describe("isAuthRoute", () => {
      it("should return true for login route", () => {
        expect(routeValidators.isAuthRoute("/login")).toBe(true);
      });

      it("should return true for signup route", () => {
        expect(routeValidators.isAuthRoute("/signup")).toBe(true);
      });

      it("should return true for register route", () => {
        expect(routeValidators.isAuthRoute("/register")).toBe(true);
      });

      it("should return false for removed forgot-password path", () => {
        expect(routeValidators.isAuthRoute("/forgot-password")).toBe(false);
        expect(routeValidators.isPublicRoute("/forgot-password")).toBe(false);
      });

      it("should return false for non-auth routes", () => {
        expect(routeValidators.isAuthRoute("/")).toBe(false);
        expect(routeValidators.isAuthRoute("/app")).toBe(false);
        expect(routeValidators.isAuthRoute("/pricing")).toBe(false);
      });
    });

    describe("isDashboardRoute", () => {
      it("should return true for app root route", () => {
        expect(routeValidators.isDashboardRoute("/app")).toBe(true);
      });

      it("should return true for nested app routes", () => {
        expect(routeValidators.isDashboardRoute("/app/dashboard")).toBe(true);
        expect(routeValidators.isDashboardRoute("/app/settings")).toBe(true);
      });

      it("should return false for non-app routes", () => {
        expect(routeValidators.isDashboardRoute("/")).toBe(false);
        expect(routeValidators.isDashboardRoute("/login")).toBe(false);
      });
    });
  });
});
