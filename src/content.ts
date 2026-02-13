// Content script - runs in isolated world on netflix.com

function injectPageScript(): void {
  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("page-script.js");
  script.onload = () => script.remove();
  document.documentElement.appendChild(script);
}

// Inject on load to extract authURL
injectPageScript();

// Listen for the auth URL from the injected script
let cachedAuthURL: string | null = null;

window.addEventListener("message", (event) => {
  if (event.source !== window) return;
  if (event.data?.type === "NETFLIX_AUTH_URL") {
    cachedAuthURL = event.data.authURL || null;
  }
});

// Respond to requests from the popup
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "GET_AUTH_URL") {
    if (cachedAuthURL) {
      sendResponse({ authURL: cachedAuthURL });
    } else {
      // Re-inject and wait briefly
      injectPageScript();

      const timeout = setTimeout(() => sendResponse({ authURL: null }), 2000);
      const handler = (event: MessageEvent) => {
        if (event.data?.type === "NETFLIX_AUTH_URL") {
          clearTimeout(timeout);
          window.removeEventListener("message", handler);
          cachedAuthURL = event.data.authURL || null;
          sendResponse({ authURL: cachedAuthURL });
        }
      };
      window.addEventListener("message", handler);
    }
    return true; // keep sendResponse channel open for async
  }
});
