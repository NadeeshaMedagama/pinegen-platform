test("window location mock via history API", () => {
  console.log("Before:", window.location.href, window.location.search);
  window.history.pushState({}, 'Test', '/test?utm_source=facebook&utm_medium=social');
  console.log("After:", window.location.href, window.location.search);
});
