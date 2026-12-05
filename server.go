package main

import (
	"bytes"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"strconv"
	"time"
)

type Product struct {
	ID              int    `json:"id"`
	Brand           string `json:"brand"`
	Name            string `json:"name"`
	Kind            string `json:"kind"`
	Category        string `json:"category"`
	Color           string `json:"color"`
	Material        string `json:"material"`
	Weight          string `json:"weight"`
	Fit             string `json:"fit"`
	Sizes           []int  `json:"sizes"`
	Image           string `json:"image"`
	ImageAlt        string `json:"imageAlt"`
	Description     string `json:"description"`
	Stock           int    `json:"stock"`
	Price           int    `json:"price"`
	DiscountPercent int    `json:"discountPercent"`
}

type Pricing struct {
	DiscountAmount int `json:"discountAmount"`
	FinalPrice     int `json:"finalPrice"`
}

type CatalogItem struct {
	Product
	Pricing
}

func loadCatalog() ([]CatalogItem, error) {
	// The array is also loaded directly by the static version of the site.
	data, err := os.ReadFile("js/data.js")
	if err != nil {
		return nil, err
	}
	data = bytes.TrimSpace(data)
	data = bytes.TrimPrefix(data, []byte("window.PACE_PRODUCTS = "))
	data = bytes.TrimSuffix(data, []byte(";"))

	var products []Product
	if err := json.Unmarshal(data, &products); err != nil {
		return nil, err
	}

	items := make([]CatalogItem, 0, len(products))
	for _, product := range products {
		items = append(items, CatalogItem{Product: product, Pricing: calculatePricing(product)})
	}
	return items, nil
}

func calculatePricing(product Product) Pricing {
	// Prices are whole rubles. Adding 50 before division rounds halves up.
	discount := (product.Price*product.DiscountPercent + 50) / 100
	return Pricing{DiscountAmount: discount, FinalPrice: product.Price - discount}
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(value); err != nil {
		log.Printf("JSON response: %v", err)
	}
}

func main() {
	catalog, err := loadCatalog()
	if err != nil {
		log.Fatalf("Не удалось прочитать каталог: %v", err)
	}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/products", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, catalog)
	})
	mux.HandleFunc("GET /api/discount", func(w http.ResponseWriter, r *http.Request) {
		id, err := strconv.Atoi(r.URL.Query().Get("id"))
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "Укажите числовой id товара"})
			return
		}
		for _, item := range catalog {
			if item.ID == id {
				writeJSON(w, http.StatusOK, item)
				return
			}
		}
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "Товар не найден"})
	})

	mux.HandleFunc("GET /js/data.js", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/javascript; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		_, _ = w.Write([]byte("window.PACE_CATALOG_URL = '/api/products';\n"))
	})

	mux.Handle("GET /css/", http.FileServer(http.Dir(".")))
	mux.Handle("GET /images/", http.FileServer(http.Dir(".")))
	mux.HandleFunc("GET /js/main.js", func(w http.ResponseWriter, r *http.Request) {
		http.ServeFile(w, r, "js/main.js")
	})
	for _, page := range []string{"index.html", "catalog.html", "product.html", "cart.html", "order.html", "about.html", "contacts.html", "account.html"} {
		mux.HandleFunc("GET /"+page, func(w http.ResponseWriter, r *http.Request) {
			http.ServeFile(w, r, page)
		})
	}
	mux.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		http.ServeFile(w, r, "index.html")
	})

	server := &http.Server{
		Addr:              "127.0.0.1:8080",
		Handler:           mux,
		ReadHeaderTimeout: 5 * time.Second,
	}
	log.Printf("PACE: http://%s/", server.Addr)
	log.Fatal(server.ListenAndServe())
}
