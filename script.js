const colorToGlass = {
  Red: "red_stained_glass",
  Purple: "purple_stained_glass",
  Blue: "blue_stained_glass",
  Green: "green_stained_glass",
  Yellow: "yellow_stained_glass",
  Orange: "orange_stained_glass",
  Pink: "pink_stained_glass",
  Black: "black_stained_glass",
  White: "white_stained_glass"
};

document.getElementById("commandcount").addEventListener("input", () => {
  const count = parseInt(document.getElementById("commandcount").value) || 0;
  const container = document.getElementById("commandsdiv");
  container.innerHTML = "<h4>Commands</h4>";
  for (let i = 0; i < count; i++) {
    const row = document.createElement("div");
    row.innerHTML = `
      <input type="text" placeholder="Command ${i + 1}"><input type="checkbox">
      <small>Is Repeating</small>
    `;
    container.appendChild(row);
  }
});

// Escape function for all Minecraft command contexts
function escape(str) {
  return str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function generateCubeCommand() {
  const container = document.getElementById("commandsdiv");
  const childDivs = container.querySelectorAll("div");

  const commands = [];
  childDivs.forEach(div => {
    const inputs = div.querySelectorAll("input");
    if (!inputs[0]) return;
    const command = inputs[0].value.trim();
    const isRepeating = inputs[1]?.checked;
    if (command) {
      commands.push({ command, isRepeating });
    }
  });

  if (commands.length === 0) {
    alert("No commands entered!");
    return;
  }

  const cubeSize = Math.ceil(Math.cbrt(commands.length));
  const yOffset = 2;
  const selectedColor = document.getElementById("color").value;
  const glassBlock = colorToGlass[selectedColor] || "glass";

  const minecarts = [];

  // Fill the cube space with stained glass
  const fillCmd = `/fill ~-1 ~${yOffset - 1} ~-1 ~${cubeSize} ~${yOffset + cubeSize} ~${cubeSize} minecraft:${glassBlock} replace air`;
  minecarts.push(`{id:"minecraft:command_block_minecart",Command:"${escape(fillCmd)}"}`);

  // Set the command blocks inside the glass cube
  commands.forEach(({ command, isRepeating }, index) => {
    const x = index % cubeSize;
    const y = yOffset + Math.floor(index / (cubeSize * cubeSize));
    const z = Math.floor(index / cubeSize) % cubeSize;
    const blockType = isRepeating ? "repeating_command_block" : "command_block";
    const setCmd = `/setblock ~${x} ~${y} ~${z} minecraft:${blockType}{Command:"${escape(command)}",auto:1b,TrackOutput:0b} replace`;
    minecarts.push(`{id:"minecraft:command_block_minecart",Command:"${escape(setCmd)}"}`);
  });

  // Cleanup section — kills minecarts and removes starting block
  const cleanupCommands = [
    `/kill @e[type=command_block_minecart,distance=..5]`,
    `/setblock ~ ~ ~ air`
  ];
  cleanupCommands.forEach(cmd => {
    minecarts.push(`{id:"minecraft:command_block_minecart",Command:"${escape(cmd)}"}`);
  });

  // Final summon command
  const summon = `/summon falling_block ~ ~1 ~ {BlockState:{Name:"minecraft:activator_rail",Properties:{powered:"true"}},Time:1,Passengers:[${minecarts.join(",")}]}`;

  document.getElementById("output").value = summon;
}

function copyToClipboard() {
  const output = document.getElementById("output");
  output.select();
  output.setSelectionRange(0, 99999);
  navigator.clipboard.writeText(output.value)
    .then(() => alert("Copied to clipboard!"))
    .catch(err => alert("Copy failed: " + err));
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("copy").addEventListener("click", copyToClipboard);
  document.getElementById("generate").addEventListener("click", generateCubeCommand);
});
