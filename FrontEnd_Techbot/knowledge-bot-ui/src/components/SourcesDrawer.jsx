import React from "react";
import { Drawer, Box, Typography, Divider, Button } from "@mui/material";

export default function SourcesDrawer({ open, onClose, sources }) {
  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box sx={{ width: 360 }} className="p-4">
        <Typography variant="h6" sx={{ fontWeight: 900 }}>
          Sources
        </Typography>
        <Typography sx={{ opacity: 0.75, fontSize: 13, mt: 0.5 }}>
          Links open the uploaded file.
        </Typography>

        <Divider sx={{ my: 2 }} />

        {(!sources || sources.length === 0) && (
          <Typography sx={{ opacity: 0.7, fontSize: 13 }}>
            No sources yet. Ask a question first.
          </Typography>
        )}

        <div className="space-y-3">
          {(sources || []).map((s, i) => (
            <div key={i} className="rounded-2xl border border-white/10 bg-white/5 p-3">
              <Typography sx={{ fontWeight: 800, fontSize: 14 }}>
                {s.filename || "Unknown file"}
              </Typography>
              <Typography sx={{ opacity: 0.75, fontSize: 12, mt: 0.5 }}>
                Page: {s.page ?? "-"} • Chunk: {s.chunk ?? "-"}
              </Typography>
              {s.file_url && (
                <Button
                  sx={{ mt: 1 }}
                  size="small"
                  variant="outlined"
                  onClick={() => window.open(s.file_url, "_blank")}
                >
                  Open file
                </Button>
              )}
            </div>
          ))}
        </div>
      </Box>
    </Drawer>
  );
}