/* Draws the "share your call" image on a <canvas>. */

/* Canvas can't wrap text by itself, so we add words until the line is too wide. */
function drawWrappedText(pen, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + " ";
    if (pen.measureText(testLine).width > maxWidth && i > 0) {
      pen.fillText(line, x, y);
      line = words[i] + " ";
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  pen.fillText(line, x, y);
  return y;
}

export function drawShareCard(canvas, bet, handle) {
  const pen = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  pen.fillStyle = "#141026"; pen.fillRect(0, 0, W, H);
  pen.fillStyle = "rgba(255,62,160,.25)"; pen.beginPath(); pen.arc(W - 60, 60, 150, 0, Math.PI * 2); pen.fill();
  pen.fillStyle = "#c6ff3d"; pen.font = "bold 38px Arial"; pen.fillText("BOLBET", 40, 70);
  pen.fillStyle = "#a79fc4"; pen.font = "bold 16px Arial"; pen.fillText(bet.category.toUpperCase(), 40, 108);
  pen.fillStyle = "#f6f3ff"; pen.font = "bold 28px Arial";
  const y = drawWrappedText(pen, bet.question, 40, 170, 520, 36);
  pen.fillStyle = "#a79fc4"; pen.font = "bold 18px Arial";
  pen.fillText(handle ? handle.toUpperCase() + "'S CALL" : "YOUR CALL", 40, y + 60);
  pen.fillStyle = "#c6ff3d"; pen.font = "bold 26px Arial";
  pen.fillText(bet.myVote === "A" ? bet.optionA : bet.optionB, 40, y + 96);

  let resultText = "IN PLAY", resultColour = "#3ed9ff";
  if (bet.closed) {
    if (bet.payout > 0) { resultText = "WON +" + bet.payout + " CLOUT"; resultColour = "#c6ff3d"; }
    else { resultText = "LOST " + Math.abs(bet.payout) + " CLOUT"; resultColour = "#ff3ea0"; }
  }
  pen.fillStyle = resultColour; pen.font = "bold 28px Arial"; pen.fillText(resultText, 40, H - 90);
  pen.fillStyle = "#a79fc4"; pen.font = "16px Arial"; pen.fillText("No real money, just clout.", 40, H - 40);
}
