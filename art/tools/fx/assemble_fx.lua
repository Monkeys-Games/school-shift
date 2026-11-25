local dir = app.params["dir"]
local target = app.params["target"]
local width = tonumber(app.params["width"])
local height = tonumber(app.params["height"])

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

local spr = Sprite(width, height, ColorMode.RGB)
spr.layers[1].name = "fx"
for f = 2, #durations do
  spr:newEmptyFrame()
end

local seen = {}
local colors = {}
for f = 1, #durations do
  spr.frames[f].duration = tonumber(durations[f]) / 1000
  local image = Image { fromFile = string.format("%s/f%02d.png", dir, f) }
  spr:newCel(spr.layers[1], f, image, Point(0, 0))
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

local palette = Palette(#colors)
for i, c in ipairs(colors) do
  palette:setColor(i - 1, c)
end
spr:setPalette(palette)

for _, line in ipairs(tags) do
  local name, from, to = line:match("([^,]+),([^,]+),([^,]+)")
  local tag = spr:newTag(tonumber(from), tonumber(to))
  tag.name = name
  tag.aniDir = AniDir.FORWARD
end

spr:saveAs(target)
print("saved " .. #durations .. " frames")
