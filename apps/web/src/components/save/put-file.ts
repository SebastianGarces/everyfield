export function putFile(
	signed: { url: string; headers: Record<string, string> },
	file: File,
	onProgress: (share: number) => void,
): Promise<"stored" | "lost" | "refused"> {
	return new Promise((done) => {
		const xhr = new XMLHttpRequest();
		xhr.open("PUT", signed.url);
		for (const [name, value] of Object.entries(signed.headers)) xhr.setRequestHeader(name, value);
		xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
		xhr.onload = () =>
			done(
				(xhr.status >= 200 && xhr.status < 300) || xhr.status === 412
					? "stored"
					: xhr.status >= 500
						? "lost"
						: "refused",
			);
		xhr.onerror = xhr.ontimeout = xhr.onabort = () => done("lost");
		xhr.send(file);
	});
}
