import { execFileSync } from "node:child_process";

export function encode(source, caption, output) {
	const range = execFileSync(
		"ffprobe",
		["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=color_range", "-of", "csv=p=0", source],
		{ encoding: "utf8" },
	).trim();
	const normalize = range === "pc" ? "scale=in_range=full:out_range=tv," : "";
	execFileSync("ffmpeg", [
		"-loglevel",
		"error",
		"-i",
		source,
		"-i",
		caption,
		"-filter_complex",
		`[0:v]${normalize}pad=iw:ih+48:0:48[app];[app][1:v]overlay=0:0`,
		"-c:v",
		"libx264",
		"-pix_fmt",
		"yuv420p",
		"-movflags",
		"+faststart",
		output,
	]);
}
