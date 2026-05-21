import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";

// Import Routes
import publicCategoryRoutes from "./routes/public/categoryRoutes";
import publicArticleRoutes from "./routes/public/articleRoutes";
import publicJobOfferRoutes from "./routes/public/jobOfferRoutes";
import publicMultimediaRoutes from "./routes/public/multimediaRoutes";
import publicCompanyProfileRoutes from "./routes/public/companyProfileRoutes";

import authRoutes from "./routes/auth/authRoutes";
import adminRoutes from "./routes/admin/adminRoutes";
import redactionRoutes from "./routes/redaction/redactionRoutes";
import redactionAuthRoutes from "./routes/redaction/authRoutes";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Health check
app.get("/", (req: Request, res: Response) => {
  res.json({ message: "Bienvenue sur l'API Node.js de Lencre (Connecté à Supabase) 🚀" });
});

// ===== Authentication =====
app.use("/api/v1/auth", authRoutes);

// ===== Protected Routes (Admin & Redaction) =====
app.use("/api/v1", adminRoutes);
app.use("/api/v1/redaction/auth", redactionAuthRoutes);
app.use("/api/v1/redaction", redactionRoutes);

// ===== Routes Publiques (identiques à l'ancien Laravel) =====
app.use("/api/v1/categories", publicCategoryRoutes);
app.use("/api/v1/articles", publicArticleRoutes);
app.use("/api/v1/job-offers", publicJobOfferRoutes);
app.use("/api/v1/multimedia", publicMultimediaRoutes);
app.use("/api/v1/company-profiles", publicCompanyProfileRoutes);

app.listen(PORT, () => {
  console.log(`✅ Serveur démarré sur http://localhost:${PORT}`);
});
