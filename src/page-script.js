// This script runs in the page's main world (not the content script's isolated world).
// It reads the Netflix auth token and posts it back via window.postMessage.
(function () {
  try {
    const authURL =
      window.netflix?.reactContext?.models?.memberContext?.data?.userInfo
        ?.authURL;
    window.postMessage(
      { type: "NETFLIX_AUTH_URL", authURL: authURL || null },
      "*"
    );
  } catch (e) {
    window.postMessage({ type: "NETFLIX_AUTH_URL", error: e.message }, "*");
  }
})();
