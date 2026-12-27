const button = document.querySelector("button");
button.addEventListener("click", async () => {
  const prompt = document.querySelector("blockquote");
  try {
    await navigator.clipboard.writeText(prompt.innerText);
    button.textContent = "کپی شد";
  } catch {
    window.getSelection().selectAllChildren(prompt);
    button.textContent = "متن انتخاب شد؛ کپی کنید";
  }
});
