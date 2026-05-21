import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

// Nous utiliserons la Service Role Key coté backend pour bypasser les RLS (Row Level Security)
// si nécessaire pour des opérations d'administration.
const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export const supabase = createClient(supabaseUrl, supabaseKey);
