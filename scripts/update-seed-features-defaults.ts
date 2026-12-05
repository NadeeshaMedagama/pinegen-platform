import fs from "fs";
import path from "path";

const newFeaturesSections = [
    {
      "id": "instant-code-generation",
      "title": "Instant Code Generation",
      "subtitle": "Instant Pine Script AI Code Generation",
      "body": "PineGen AI helps traders turn ideas into usable TradingView strategies in seconds with AI for Pine Script that is built for speed, accuracy, and usability. Instead of spending hours writing and fixing code manually, users can describe their strategy in plain English and get Pine Script v6 code that is structured, readable, syntax-highlighted, and ready to use inside TradingView.",
      "highlightText": "For beginners, it removes the coding barrier.\nFor advanced users, it reduces friction and speeds up the path from idea to backtest.",
      "videoUrl": "https://cms.pinegen.ai/uploads/1_feature_demo_instant_7cfc3f929c.mp4",
      "isVisible": true,
      "benefitsTitle": "What This Feature Does",
      "benefitsSubtitle": "Turn natural language trading idea into Pine Script v6 instantly",
      "benefits": [
        {
          "title": "No coding knowledge required",
          "description": "Users can create Pine Script strategies without learning syntax from scratch. PineGen AI makes Pine Script for TradingView more accessible by translating strategy ideas into code automatically."
        },
        {
          "title": "Fast generation",
          "description": "Instead of manually building strategies line by line, users can generate code within seconds. This shortens the time between idea, testing, and refinement."
        },
        {
          "title": "High code accuracy",
          "description": "PineGen AI is built to produce logic that is structured and reliable, helping users avoid unnecessary rewriting and reduce mistakes early in the workflow."
        },
        {
          "title": "Bug-free code",
          "description": "The feature is designed around a validation-first approach, helping generate 100% bug-free code that compiles cleanly and is ready for use in Tradingview code editor."
        },
        {
          "title": "TradingView-ready results",
          "description": "The generated code is created for practical use in TradingView, not just for display. Users can move directly from prompt to usable Pine Script strategy output."
        }
      ],
      "trustPositioning": {
        "title": "Trust / Performance Positioning",
        "subtitle": "Built for speed, clarity, and reliable Pine Script Code",
        "body": [
          "Instant code generation without typical setup complexity. PineGen AI delivers generated code that you can actually use-no repeated fix routine being done. The same exact code can be tested immediately. TradingView gets community.",
          "The feature is especially valuable because it reduces traditional time spent on writing code in Pine Script (like complexity, syntax mistakes, code format quality, error-free output, code structure quality)."
        ]
      },
      "ctaBlock": {
        "title": "Generate Pine Script from your strategy idea instantly with PineGen AI.",
        "buttonLabel": "Get Started",
        "buttonLink": "/app"
      },
      "stepsTitle": "How It Works",
      "stepsSubtitle": "How PineGen AI code generation works",
      "steps": [
        {
          "title": "Describe your strategy idea",
          "imageUrl": "https://cms.pinegen.ai/uploads/Instant_Code_Generation_03_1_1_fbbd191c00.png",
          "description": "Type your trading idea in plain English, including indicators, entry rules, exit rules, risk settings, or any custom logic you want."
        },
        {
          "title": "Generate clean Pine Script v6",
          "imageUrl": "https://cms.pinegen.ai/uploads/Instant_Code_Generation_03_2_1_bab0ee888c.png",
          "description": "PineGen AI instantly processes your prompt and generates structured, valid code that's fully compatible with the latest TradingView standards."
        },
        {
          "title": "Test it on TradingView",
          "imageUrl": "https://cms.pinegen.ai/uploads/Instant_Code_Generation_03_3_35688bc77b.png",
          "description": "Copy the code, paste it into the TradingView Pine Editor, and immediately see your strategy applied to the live chart."
        }
      ]
    },
    {
      "id": "real-time-code-compilation-and-validation",
      "title": "Real-Time Code Compilation and Validation",
      "subtitle": "Real-Time Code Compilation and Validation for Pine Script",
      "body": "PineGen AI helps users generate Pine Script for TradingView with a workflow that focuses on both speed and correctness. Instead of only producing code and leaving the user to deal with issues afterward, PineGen AI applies real-time compilation and validation during the generation process. This helps improve code accuracy, support correct logic, and reduce the number of errors like syntax issues before users move on to refinement, live preview, or backtesting.\n\nThis feature is especially useful for users who want to create code from natural language prompts, refine an existing strategy, or fix Pine Script code without getting slowed down by repeated syntax problems. It gives beginners and experienced users a more dependable way to generate, validate, and improve TradingView-ready scripts with less manual effort.",
      "videoUrl": "https://cms.pinegen.ai/uploads/2_feature_demo_real_time_67eb4cf7dc.mp4",
      "isVisible": true,
      "cardsBlock": {
        "title": "What This Feature Does",
        "subtitle": "Turn natural language trading idea into Pine Script v6 instantly",
        "items": [
          "Helps PineGen AI produce code that is cleaner, more accurate, and more usable for real TradingView use.",
          "PineGen AI is built to produce logic that is structured and reliable, helping users avoid unnecessary rewriting and reduce mistakes early in the workflow.",
          "Supports both new code generation and debugging, making it useful for users looking for a Pine Script code generator, Pine Script debugger, or a better way to fix Pine Script code.",
          "Adds a validation layer that helps make the overall experience smoother and more reliable."
        ]
      },
      "whyIsItUseful": {
        "title": "Core Benefits",
        "items": [
          { "title": "Higher Code Accuracy", "description": "By validating code during generation, PineGen AI helps reduce avoidable issues and supports cleaner, more accurate output from the beginning." },
          { "title": "Better Support for Correct Logic", "description": "This feature is not only about syntax. It also helps produce better structured Pine Script that is more suitable for actual TradingView strategy workflows." },
          { "title": "Fast Generation with Fewer Interruptions", "description": "Users can move faster because less time is wasted on broken output, repeated syntax fixes, and manual correction cycles." },
          { "title": "Easier Debugging", "description": "For users who want to debug code, repair existing scripts, or improve strategy logic, this feature helps make the troubleshooting process smoother." },
          { "title": "More Beginner-Friendly", "description": "Users with little or no coding knowledge can still generate Pine Script with more confidence because the system helps validate the output during the workflow." },
          { "title": "Stronger TradingView Readiness", "description": "The code is in a better state for the next steps, whether the user wants to refine it, explain it, preview it, or backtest it." }
        ]
      },
      "stepsTitle": "How It Works",
      "stepsSubtitle": "How real-time code compilation and validation works in PineGen AI",
      "steps": [
        {
          "title": "Enter your strategy idea in plain English to start generating Pine Script.",
          "description": "This image shows the starting point of the feature. The user describes what they want to build, fix, or improve, and PineGen AI uses that input to generate Pine Script. This makes it easier for users to begin without needing to write code manually.",
          "imageUrl": "https://cms.pinegen.ai/uploads/Instant_Code_Generation_03_1_1_fbbd191c00.png"
        },
        {
          "title": "PineGen AI generates Pine Script v6 and checks the code during the process.",
          "description": "The system actively validates your logic against TradingView's compiler rules in real-time, catching and fixing syntax errors before the final output is presented.",
          "imageUrl": "https://cms.pinegen.ai/uploads/Instant_Code_Generation_03_2_1_bab0ee888c.png"
        }
      ],
      "trustPositioning": {
        "title": "Trust and Performance Positioning",
        "body": [
          "PineGen AI is built around a validation-first approach, not just raw code generation. That matters because users do not only want speed. They also want code that is usable, accurate, and easier to trust in real TradingView workflows.",
          "By combining real-time compilation, validation, auto-correction, and fast generation, PineGen AI helps reduce the chance of error-prone output and supports a smoother path from prompt to TradingView-ready code.",
          "This is especially useful for users searching for a Pine Script debugger, Pine Script error fixer AI, TradingView strategy generator, or Pine Script code generator. It gives them a more dependable way to generate, debug, and improve code with less manual effort."
        ]
      },
      "ctaBlock": {
        "title": "Generate Pine Script with Real-Time Validation",
        "subtitle": "Create faster, cleaner, and more reliable Pine Script for TradingView with PineGen AI.",
        "buttonLabel": "Get Started",
        "buttonLink": "/app"
      }
    },
    {
      "id": "iterative-refinement",
      "title": "Iterative Refinement / Code Refactoring",
      "subtitle": "Improve, Fix, and Fine-Tune Pine Script Without Starting Over",
      "body": "PineGen AI helps users improve generated or existing Pine Script through Iterative Refinement / Code Refactoring. Users can paste their current Pine Script or AI-generated code into PineGen AI and clearly explain what they want changed, whether that means fixing bugs, improving entries or exits, adjusting logic, cleaning up code structure, or converting older scripts to Pine Script v6.\n\nInstead of treating code generation as a one-time result, this feature gives users a more practical way to keep improving the same script step by step. It is especially useful for debugging code, refining strategy behavior, optimising existing scripts, and making targeted improvements.",
      "videoUrl": "https://cms.pinegen.ai/uploads/3_feature_demo_Iterative_Refinement1_18a1029bb9.mp4",
      "isVisible": true,
      "benefitsTitle": "What This Feature Does",
      "benefits": [
        { "title": "Code refinement support", "description": "Users can create Pine Script strategies without learning syntax from scratch. PineGen AI makes Pine Script for TradingView more accessible by translating strategy ideas into code automatically." },
        { "title": "Debugging and error fixing", "description": "PineGen AI supports debugging by helping identify errors, fix issues, and clean up code structure so the script works more smoothly." },
        { "title": "Strategy logic tuning", "description": "Users can fine-tune entry rules, exit rules, signals, conditions, and strategy behaviour without rewriting everything from scratch." },
        { "title": "Pine Script v6 upgrade", "description": "PineGen AI helps update older Pine Script code to version 6, making existing scripts more modern, compatible, and easier to maintain." },
        { "title": "Less repeated rework", "description": "Instead of recreating a script again and again, users can improve the existing output step by step, saving time during testing and optimisation." }
      ],
      "howToUseIt": {
        "title": "How to Use It",
        "body": [
          "Users can paste their existing Pine Script or generated code into PineGen AI and clearly explain what they want changed. This can include fixing bugs, improving entries or exits, adjusting logic, cleaning up structure, or converting code to Pine Script v6.",
          "For the best results, it is recommended to provide both:",
          "- the current code",
          "- a clear explanation of what needs to be changed",
          "This gives PineGen AI better context and helps it return more accurate improvements."
        ]
      },
      "whyIsItUseful": {
        "title": "Core Benefits",
        "items": [
          { "title": "Improve generated code before finalising it", "description": "Users can keep refining the result instead of accepting the first generation as the final output." },
          { "title": "Fix bugs and debug code more easily", "description": "This feature helps users repair errors, correct broken logic, and improve scripts more efficiently." },
          { "title": "Focus more on meaningful improvements", "description": "Less time is wasted on repeated syntax fixes, so users can focus more on logic, signal tuning, and better feature-building." },
          { "title": "Supports Pine Script v6 conversion", "description": "Users can modernise outdated code and make it more relevant for current TradingView use." }
        ]
      },
      "ctaBlock": {
        "title": "Refine and improve Pine Script with less manual effort",
        "subtitle": "Use PineGen AI to fix errors, fine-tune logic, and improve strategy code step by step.",
        "buttonLabel": "Get Started",
        "buttonLink": "/app",
        "style": "gradient"
      },
      "ctaBlock2": {
        "title": "Need to update or repair existing Pine Script?",
        "subtitle": "Try PineGen AI to refactor code, optimise strategies, and convert scripts to Pine Script v6 more easily.",
        "buttonLabel": "Try the App",
        "buttonLink": "/app",
        "style": "horizontal"
      }
    },
    {
      "id": "chat-continuation-memory",
      "title": "Chat Continuation Memory",
      "subtitle": "Continue Building, Refining, and Debugging Without Repeating Everything",
      "body": "PineGen AI's Chat Continuation Memory helps users continue the same Pine Script conversation more naturally. Instead of treating every prompt like a completely new request, PineGen AI can remember the context of the current chat, including earlier instructions, generated code, and recent changes. This makes it easier to keep improving a strategy, debug code, ask follow-up questions, or refine earlier output without repeating everything again.",
      "videoUrl": "https://cms.pinegen.ai/uploads/4_feature_demo_Chat_Continuation_Memory_9921deede9.mp4",
      "isVisible": true,
      "highlightText": "This feature is especially useful for users who want to build a strategy over multiple prompts, make step-by-step improvements, or continue working on the same idea with less repetition and more clarity.",
      "whatIsIt": {
        "title": "What Is Chat Continuation Memory?",
        "body": [
          "Chat Continuation Memory is a feature that helps PineGen AI remember the context of the current chat. It keeps track of the conversation so users can continue working on the same Pine Script task more smoothly.",
          "This means PineGen AI can understand what was asked earlier, what code was already generated, what changes were requested, and what direction the user wants to take next. Instead of starting from zero each time, users can continue from the current point in the chat."
        ]
      },
      "cardsBlock": {
        "title": "What This Feature Does",
        "items": [
          "Remembers the context of the current chat",
          "Helps PineGen AI follow earlier instructions and code changes",
          "Makes follow-up prompts easier and more useful",
          "Reduces the need to repeat the same strategy details",
          "Supports step-by-step refinement, debugging, and code improvement"
        ]
      },
      "howToUseIt": {
        "title": "How to Use It",
        "body": [
          "Users can start a chat in PineGen AI by entering a prompt to generate, fix, explain, or improve Pine Script. After the first response, they can continue using the same chat to ask for changes, request refinements, fix issues, or ask questions about the generated code.",
          "For the best experience, users should keep the same strategy or coding task inside the same chat. This allows PineGen AI to use the earlier context more effectively and return more relevant follow-up responses."
        ]
      },
      "whyIsItUseful": {
        "title": "Core Benefits",
        "items": [
          { "title": "Less repetition", "description": "Users do not need to rewrite the same strategy details every time they want to make a change." },
          { "title": "Better step-by-step refinement", "description": "This feature helps users improve one script over several prompts instead of restarting from scratch." },
          { "title": "More efficient debugging", "description": "Users can ask PineGen AI to fix or explain code with awareness of what was already generated earlier in the chat." },
          { "title": "More beginner-friendly", "description": "Beginners can continue asking follow-up questions in simple language without needing to restate the full request each time." }
        ]
      },
      "stepsTitle": "How It Works",
      "steps": [
        {
          "title": "Start the conversation with your first Pine Script request.",
          "description": "Type your trading idea in plain English, including indicators, entry rules, exit rules, risk settings, or any custom logic you want.",
          "imageUrl": "https://cms.pinegen.ai/uploads/Chat_Continuation_Memory_01_80e97eba8b.png"
        },
        {
          "title": "Continue with follow-up changes in the same conversation.",
          "description": "PineGen AI remembers your instructions. Keep the same strategy inside one chat for the best experience.",
          "imageUrl": "https://cms.pinegen.ai/uploads/Chat_Continuation_Memory_02_4a56d44aa6.png"
        },
        {
          "title": "Keep improving the same script with connected follow-up prompts.",
          "description": "Ask for changes, request refinements, fix issues, or ask questions about the generated code.",
          "imageUrl": "https://cms.pinegen.ai/uploads/Chat_Continuation_Memory_03_3cb26c2711.png"
        }
      ],
      "whoIsItFor": {
        "title": "Who This Feature Is For",
        "items": [
          "Beginners asking follow-up questions",
          "Users refining a strategy over multiple prompts",
          "Traders comparing or adjusting strategy ideas",
          "Users debugging or improving existing Pine Script",
          "Anyone who wants a more connected chat experience"
        ]
      },
      "ctaBlock": {
        "title": "Keep building without starting over",
        "subtitle": "Use PineGen AI to continue Pine Script conversations with better context and less repetition.",
        "buttonLabel": "Get Started",
        "buttonLink": "/app",
        "style": "gradient"
      }
    },
    {
      "id": "thread-management",
      "title": "Thread Management",
      "subtitle": "Thread Management for Organized Pine Script Workflows",
      "body": "Thread management in PineGen AI helps users keep their strategy-building work organized separately in chat threads as they generate, refine, debug, and improve Pine Script code. Instead of keeping every idea in one long conversation, users can manage separate threads for different strategies, tests, or experiments. This makes it easier to track progress, return to older work, and maintain a cleaner workflow while building pine script ai strategies for TradingView.",
      "videoUrl": "https://cms.pinegen.ai/uploads/5_feature_demo_Thread_Management_2_4b3c0c1932.mp4",
      "isVisible": true,
      "whatIsIt": {
        "title": "What is a thread in PineGen AI?",
        "body": [
          "A thread is a separate conversation workspace inside PineGen AI where a user can build and continue a specific Pine Script strategy or coding task. Each thread keeps its own context, prompts, and generated outputs, allowing users to work on different ideas without mixing them together.",
          "For example, a user may keep one thread for a moving average crossover strategy, another for a breakout strategy, and another for debugging an existing TradingView script. This makes PineGen AI more practical for users who work on multiple ideas at the same time."
        ]
      },
      "benefitsTitle": "Why thread management is useful",
      "benefits": [
        { "title": "Keeps strategy work organized", "description": "Users can separate different Pine Script ideas into different threads instead of mixing everything into one conversation." },
        { "title": "Makes continuation easier", "description": "Since each thread has its own context, users can return to the right conversation and continue refining the correct strategy." },
        { "title": "Reduces confusion", "description": "When strategies, debugging tasks, and testing ideas are separated properly, it becomes easier to understand what each conversation is about." },
        { "title": "Helps with long-term workflow", "description": "Users who build multiple strategies over time can manage their work more clearly and find previous conversations faster." },
        { "title": "Supports cleaner iteration", "description": "Thread management works especially well with chat continuation, because each thread becomes a focused workspace for that specific Pine Script task." }
      ],
      "faqLikeList": {
        "title": "Rename and Delete",
        "items": [
          {
            "question": "How to open a new thread?",
            "answers": [
              "Go to the app and click new chart in the sidebar.",
              "This opens a new chat so you can keep building from there."
            ]
          },
          {
            "question": "How to rename a thread?",
            "answers": [
              "Find the thread in the sidebar, right click and use the rename option to edit its title.",
              "Choose a clear name based on the strategy or task so it is easier to find later."
            ]
          },
          {
            "question": "How to delete a thread?",
            "answers": [
              "Locate the thread you no longer need, right click on the thread and click the delete option.",
              "This helps keep your workspace clean and removes old or unnecessary conversations."
            ]
          }
        ]
      },
      "bestWayToUse": {
        "title": "Best way to use threads in real workflows",
        "body": [
          "A user building with PineGen AI may generate several strategies over time. One may be focused on trend-following logic, another on mean reversion, and another on improving a previous script. If all of these are placed in one conversation, the workflow can become harder to manage.",
          "With proper thread management, each idea stays in its own place. Users can name threads clearly, continue the right conversation later, and remove clutter when certain threads are no longer needed. This creates a more efficient experience for anyone using pine script for tradingview and refining multiple strategies over time."
        ]
      }
    },
    {
      "id": "live-preview-chart",
      "title": "Live Preview Chart",
      "subtitle": "See Your Strategy Output in a More Visual and Usable Way",
      "body": "Thread management in PineGen AI helps users keep their strategy-building work organized separately in chat threads as they generate, refine, debug, and improve Pine Script code. Instead of keeping every idea in one long conversation, users can manage separate threads for different strategies, tests, or experiments. This makes it easier to track progress, return to older work, and maintain a cleaner workflow while building pine script ai strategies for TradingView.\n\nThis feature is especially useful for users who want a clearer way to review strategy output, spot whether the result looks aligned with their idea, and continue refining the script with better context.",
      "videoUrl": "https://cms.pinegen.ai/uploads/6_feature_demo_Live_Preview_Chart_d438458b2a.mp4",
      "isVisible": true,
      "cardsBlock": {
        "title": "What this feature does",
        "items": [
          "Shows generated Pine Script strategy output in a Tradingview chart view",
          "Helps users review strategy structure more clearly",
          "Makes it easier to understand what the generated result is doing",
          "Gives users more confidence before moving to the next step"
        ]
      },
      "whyIsItUseful": {
        "title": "Core Benefits",
        "items": [
          { "title": "More visual understanding", "description": "Users can review strategy output through a chart instead of relying only on raw code." },
          { "title": "Easier strategy review", "description": "The visual format helps users understand the generated result more quickly." },
          { "title": "Helpful before refinement", "description": "The chart preview helps users decide whether they want to improve or adjust the strategy further." },
          { "title": "Supports a smoother product experience", "description": "It makes PineGen AI feel more practical and user-friendly by combining code generation with visual review." }
        ]
      },
      "ctaBlock": {
        "title": "Review your strategy in a more visual way",
        "subtitle": "Use Live Preview Chart to understand your Pine Script output more clearly inside PineGen AI.",
        "buttonLabel": "Get Started",
        "buttonLink": "/app",
        "style": "gradient"
      }
    },
    {
      "id": "backtesting-summary",
      "title": "Backtesting Summary",
      "subtitle": "Understand Strategy Performance with a Simple Backtesting Summary",
      "body": "PineGen AI's Backtesting Summary helps users review how their generated Pine Script strategy performs through a clear set of key performance metrics. Instead of relying only on code output, users can also see a simple summary that highlights profitability, risk, trade activity, and overall strategy quality.\n\nThis feature is especially useful for users who want a faster and more practical way to understand whether a strategy looks strong, weak, stable, or worth improving further. It gives users a clearer basis for refinement by showing the main numbers that matter after testing.",
      "videoUrl": "https://cms.pinegen.ai/uploads/7_feature_demo_backtesting_d5ebe4e791.mp4",
      "isVisible": true,
      "cardsBlock": {
        "title": "What This Feature Does",
        "items": [
          "Shows the main backtesting metrics in one clear summary",
          "Helps users understand profitability, risk, and trade quality more easily",
          "Makes strategy review faster and more practical",
          "Gives users a stronger basis for refinement and improvement",
          "Supports a more complete strategy-building experience beyond code generation"
        ]
      },
      "whyIsItUseful": {
        "title": "Core Benefits",
        "items": [
          { "title": "Faster performance review", "description": "Users can understand strategy results quickly without digging through raw testing output." },
          { "title": "Clearer refinement decisions", "description": "The summary helps users see whether the strategy needs better entries, exits, risk control, or overall logic changes." },
          { "title": "More beginner-friendly testing insight", "description": "Users with less technical experience can still get a meaningful view of strategy performance." },
          { "title": "Better connection between generation and testing", "description": "This feature helps PineGen AI feel more complete by connecting code generation with performance review." }
        ]
      },
      "metricsList": {
        "title": "What Each Metric Tells You and Why It Matters",
        "items": [
          { "title": "Total P&L", "bullet": "This shows the overall profit or loss produced by the strategy during the test period.", "whyItMatters": "It helps users quickly understand whether the strategy was profitable overall." },
          { "title": "Max Drawdown Value", "bullet": "This shows the largest drop in account value during the backtest in absolute terms.", "whyItMatters": "It helps users understand the biggest loss drop the strategy experienced in actual value terms." },
          { "title": "Max Drawdown Percentage", "bullet": "This shows the largest percentage drop from a peak during the backtest.", "whyItMatters": "It gives a clearer view of risk by showing how severe the worst losing period was in percentage terms." },
          { "title": "Total Trades", "bullet": "This shows how many trades the strategy took during the backtest period.", "whyItMatters": "It helps users understand whether the strategy is highly active or more selective." },
          { "title": "Win Rate", "bullet": "This shows the percentage of trades that closed in profit.", "whyItMatters": "It helps users understand how often the strategy wins, which can be useful for judging consistency, but it should still be reviewed together with profit and drawdown." },
          { "title": "Profit Factor", "bullet": "This shows the relationship between gross profit and gross loss.", "whyItMatters": "It helps users judge whether the strategy's winning trades meaningfully outweigh its losing trades." }
        ]
      },
      "ctaBlock": {
        "title": "Review strategy performance more clearly",
        "subtitle": "Use Backtesting Summary to understand profit, drawdown, trade activity, and overall strategy quality in one place.",
        "buttonLabel": "Get Started",
        "buttonLink": "/app",
        "style": "gradient"
      }
    },
    {
      "id": "code-explanation",
      "title": "Code Explanation",
      "subtitle": "Understand Pine Script More Clearly with Code Explanation",
      "body": "PineGen AI's Code Explanation feature helps users understand Pine Script more easily by turning code into clear, readable explanations when requested. Instead of only showing the strategy code, PineGen AI can explain how the logic works, including entries, exits, conditions, calculations, and other important parts of the script.\n\nThis makes it easier for beginners, no-code users, and anyone who wants more clarity when reviewing Pine Script to understand the code with more confidence before refining, testing, or using it further.",
      "videoUrl": "https://cms.pinegen.ai/uploads/8_feature_demo_Code_Explanation_ea7837dba4.mp4",
      "isVisible": true,
      "cardsBlock": {
        "title": "What This Feature Does",
        "items": [
          "Explains Pine Script logic in a clearer and more understandable way when requested",
          "Helps users understand how different parts of the strategy work",
          "Makes entries, exits, filters, and conditions easier to follow",
          "Supports beginners and non-coders who need more clarity",
          "Helps users review generated or existing code with more confidence"
        ]
      },
      "howToUseIt": {
        "title": "How to Use It",
        "body": [
          "Users can generate Pine Script in PineGen AI or paste existing code they want to understand better. Then they can ask PineGen AI to explain the full code, a specific section, or the strategy logic in simpler terms.",
          "For better results, users can be specific about what they want explained. For example, they can ask for:",
          "- a full explanation of the strategy",
          "- a simple explanation of the entry and exit conditions",
          "- an explanation of one code block or function",
          "- a beginner-friendly summary of how the script works",
          "This makes the feature useful for both full-code understanding and focused explanation of specific parts."
        ]
      },
      "whyIsItUseful": {
        "title": "Core Benefits",
        "items": [
          { "title": "Makes Pine Script easier to understand", "description": "Users can understand strategy logic more clearly instead of relying only on raw code." },
          { "title": "More beginner-friendly", "description": "This feature is especially useful for users with little or no coding experience." },
          { "title": "Helps users review code with more confidence", "description": "Users can better understand what the strategy is doing before making changes or using it further." },
          { "title": "Useful for both generated and existing code", "description": "It works for PineGen AI output as well as Pine Script the user already has." }
        ]
      },
      "stepsTitle": "How It Works",
      "steps": [
        {
          "title": "Start with the code you want to understand.",
          "description": "This image shows the starting point, where the user has generated or added Pine Script that they want PineGen AI to explain.",
          "imageUrl": "https://cms.pinegen.ai/uploads/Prompt_Builder_02_5a312df350.png"
        },
        {
          "title": "Ask PineGen AI to explain the full script or a specific part.",
          "description": "Request a complete breakdown or focus on specific functions, entry/exit rules, and calculations to get immediate clarity on the strategy logic.",
          "imageUrl": "https://cms.pinegen.ai/uploads/Chat_Continuation_Memory_02_4a56d44aa6.png"
        },
        {
          "title": "Understand the strategy logic in a clearer way.",
          "description": "Review simple, line-by-line explanations in plain English to verify the logic and make informed trading decisions.",
          "imageUrl": "https://cms.pinegen.ai/uploads/Chat_Continuation_Memory_03_3cb26c2711.png"
        }
      ],
      "ctaBlock": {
        "title": "Understand your Pine Script more clearly",
        "subtitle": "Use Code Explanation to turn raw Pine Script into clearer, more readable strategy logic when you need it.",
        "buttonLabel": "Get Started",
        "buttonLink": "/app",
        "style": "gradient"
      }
    },
    {
      "id": "prompt-builder",
      "title": "Prompt Builder",
      "subtitle": "Create Better Pine Script Prompts with More Clarity",
      "body": "PineGen AI's Prompt Builder helps users write clearer and more effective prompts for Pine Script generation. Instead of trying to figure out how to phrase everything on their own, users can use Prompt Builder to structure their request more easily and give PineGen AI better input from the start.\n\nThis feature is especially useful for beginners, no-code users, and anyone who wants a simpler way to describe their strategy idea. It helps users create better prompts, reduce confusion, and improve the quality of the generated result.",
      "videoUrl": "https://cms.pinegen.ai/uploads/9_feature_demo_Prompt_Builder_0c957f1f88.mp4",
      "isVisible": true,
      "whatIsIt": {
        "title": "What Is Prompt Builder?",
        "body": [
          "Prompt Builder is a feature inside PineGen AI that helps users prepare their Pine Script request in a clearer and more organised way. It guides users when writing prompts so they can explain what they want to build without needing to guess how to structure the request.",
          "Instead of starting from a blank input with no direction, users get a more guided way to describe their strategy idea. This makes the prompt-writing process easier and helps PineGen AI generate code that is more aligned with the user's goal."
        ]
      },
      "cardsBlock": {
        "title": "What this feature does",
        "items": [
          "Helps users write clearer Pine Script prompts",
          "Makes it easier to describe strategy ideas in a structured way",
          "Supports better input quality for code generation",
          "Makes PineGen AI easier to use for beginners and no-code users"
        ]
      },
      "howToUseIt": {
        "title": "How to Use It",
        "body": [
          "Users can open Prompt Builder inside PineGen AI when they want help writing a better prompt. From there, they can fill in their strategy idea in a more guided format and include the key details they want PineGen AI to follow.",
          "This can include things like:",
          "- entry conditions",
          "- exit conditions",
          "- indicators",
          "- filters",
          "- risk rules",
          "- any important strategy behaviour the user wants to include",
          "Once the prompt is prepared, the user can submit it to PineGen AI and continue with code generation."
        ]
      },
      "whyIsItUseful": {
        "title": "Core Benefits",
        "items": [
          { "title": "Makes prompt writing easier", "description": "Users get a clearer starting point instead of writing everything from scratch." },
          { "title": "Helps improve prompt quality", "description": "Better prompts can lead to more relevant and usable Pine Script output." },
          { "title": "More beginner-friendly", "description": "This feature is especially helpful for beginners who need support when writing Pine Script prompts." },
          { "title": "Reduces guesswork", "description": "Users do not have to spend as much time figuring out how to structure their request." }
        ]
      },
      "stepsTitle": "How It Works",
      "steps": [
        {
          "title": "Use Prompt Builder to create a clearer Pine Script request.",
          "description": "Select indicators, define entry/exit rules, and set risk management parameters to create a structured prompt.",
          "imageUrl": "https://cms.pinegen.ai/uploads/Prompt_Builder_02_5a312df350.png"
        },
        {
          "title": "Add the key details that shape your strategy idea.",
          "description": "Ensure you provide specific entry and exit conditions to help guide the AI in generating accurate code.",
          "imageUrl": "https://cms.pinegen.ai/uploads/Chat_Continuation_Memory_02_4a56d44aa6.png"
        },
        {
          "title": "Turn a better prompt into a stronger starting point for code generation.",
          "description": "Submit your carefully structured prompt to PineGen AI and instantly generate a more accurate and robust Pine Script.",
          "imageUrl": "https://cms.pinegen.ai/uploads/Chat_Continuation_Memory_03_3cb26c2711.png"
        }
      ],
      "whoIsItFor": {
        "title": "Who This Feature Is For",
        "items": [
          "Beginners who need help writing prompts",
          "No-code users with strategy ideas but limited technical knowledge",
          "Users who want clearer prompt structure",
          "Traders who want better Pine Script output from the start",
          "Anyone who wants a simpler way to describe a strategy idea"
        ]
      },
      "ctaBlock": {
        "title": "Write better Pine Script prompts with less guesswork",
        "subtitle": "Use Prompt Builder to describe your strategy idea more clearly inside PineGen AI.",
        "buttonLabel": "Get Started",
        "buttonLink": "/app",
        "style": "gradient"
      }
    },
    {
      "id": "user-friendly-and-ease-to-use",
      "title": "User-friendly and ease to use",
      "subtitle": "An Easy and User-Friendly Experience for Faster Pine Script Creation",
      "body": "PineGen AI is designed to be user-friendly and easy to use, so users can focus more on building strategies and less on figuring out the platform. With a clean interface, no-code generation, and a simple prompt-based experience, PineGen AI makes Pine Script strategy creation more accessible for a wider range of users.\n\nThis is especially helpful for beginners, non-coders, traders exploring strategy ideas, and even more experienced users who want a faster and simpler way to generate, refine, and review Pine Script for TradingView.",
      "videoUrl": "https://cms.pinegen.ai/uploads/10_feature_demo_User_friendly_and_ease_to_use_19bb04fedc.mp4",
      "isVisible": true,
      "whatIsIt": {
        "title": "What Makes PineGen AI User-Friendly?",
        "body": [
          "PineGen AI is built to make Pine Script strategy creation feel simpler and more approachable. Instead of requiring users to manually code everything, the platform helps them generate and improve Pine Script through plain English prompts and guided features.",
          "The clean interface also makes the experience easier to follow. Users can move from prompt input to code generation, refinement, explanation, live preview, and backtesting without dealing with an overly technical or cluttered environment."
        ]
      },
      "userTypes": {
        "title": "Type of Users Who Can Use PineGen AI",
        "items": [
          { "title": "Beginners", "description": "Users who are new to Pine Script and need a simpler starting point." },
          { "title": "No-code users", "description": "Users who want to create strategy code without writing Pine Script manually." },
          { "title": "Traders with strategy ideas", "description": "Users who know the type of strategy they want but need help turning it into code." },
          { "title": "Users improving existing scripts", "description": "Users who want to refine, debug, explain, or update Pine Script more easily." },
          { "title": "More experienced Pine Script users", "description": "Users who want a faster way to generate, test, and improve strategy ideas." }
        ]
      },
      "ctaBlock": {
        "title": "Start with no-code Pine Script generation",
        "subtitle": "Turn your trading ideas into Pine Script without needing to code everything manually.",
        "buttonLabel": "Get Started",
        "buttonLink": "/app",
        "style": "gradient"
      }
    }
];

const fileContent = `import type { FeaturesCmsPayload, FeaturesSectionItem } from "./types";

// AUTO-GENERATED by scripts/update-seed-features-defaults.ts
// Last synced: ${new Date().toISOString()}

export const FEATURES_SECTIONS: FeaturesSectionItem[] = ${JSON.stringify(newFeaturesSections, null, 2)};

export function seedFeaturesDefaults(): FeaturesCmsPayload {
  return {
    metaTitle: "PineGen AI Features | The Best Pine Script Generator",
    metaDescription: "Explore all the features of PineGen AI, from instant code generation to real-time compilation, chat memory, and backtesting.",
    h1: "PineGen AI Features",
    introText: "Everything you need to automate your trading strategies faster.",
    sections: FEATURES_SECTIONS,
  };
}
`;

fs.writeFileSync(path.join(__dirname, "../lib/cms/seed-features-defaults.ts"), fileContent, "utf-8");
console.log("Updated seed-features-defaults.ts");
