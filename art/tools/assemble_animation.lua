local dir = app.params["dir"]
local target = app.params["target"]
local names = { "corpo", "arma", "mao", "secundario" }

local function readLines(path)
  local out = {}
  for line in io.lines(path) do
    if line ~= "" then
      table.insert(out, line)
    end
  end
  return out
end

local durations = readLines(dir .. "/frames.txt")
local tags = readLines(dir .. "/tags.txt")

local first = Image { fromFile = string.format("%s/f01/%s.png", dir, names[1]) }
local spr = Sprite(first.width, first.height, ColorMode.RGB)
spr.layers[1].name = names[1]
for i = 2, #names do
  local layer = spr:newLayer()
  layer.name = names[i]
end
for f = 2, #durations do
  spr:newEmptyFrame()
end

local seen = {}
local colors = {}
for f = 1, #durations do
  spr.frames[f].duration = tonumber(durations[f]) / 1000
  for i, name in ipairs(names) do
    local image = Image { fromFile = string.format("%s/f%02d/%s.png", dir, f, name) }
    spr:newCel(spr.layers[i], f, image, Point(0, 0))
    for it in image:pixels() do
      local px = it()
      if app.pixelColor.rgbaA(px) > 0 then
        local r = app.pixelColor.rgbaR(px)
        local g = app.pixelColor.rgbaG(px)
        local b = app.pixelColor.rgbaB(px)
        local key = string.format("%02x%02x%02x", r, g, b)
        if not seen[key] then
          seen[key] = true
          table.insert(colors, Color { r = r, g = g, b = b })
        end
      end
    end
  end
end

local palette = Palette(#colors)
for i, c in ipairs(colors) do
  palette:setColor(i - 1, c)
end
spr:setPalette(palette)

for _, line in ipairs(tags) do
  local name, from, to, dirName = line:match("([^,]+),([^,]+),([^,]+),([^,]+)")
  local tag = spr:newTag(tonumber(from), tonumber(to))
  tag.name = name
  if dirName == "pingpong" then
    tag.aniDir = AniDir.PING_PONG
  else
    tag.aniDir = AniDir.FORWARD
  end
end

spr:saveAs(target)
print("saved " .. #durations .. " frames")
