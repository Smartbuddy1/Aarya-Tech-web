import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  Home,
  Images,
  PackageCheck,
  Settings,
  SlidersHorizontal,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { productPages, productPageList } from "./productPages.js";
import { deduplicateImages } from "./utils/galleryUtils.js";

const infoIcons = {
  features: Settings,
  applications: Users,
  benefits: PackageCheck,
  customization: SlidersHorizontal,
};

const concreteKiosks = [
  "ticket-kiosk",
  "health-kiosk",
  "water-atm-kiosk",
  "printing-kiosk",
  "food-kiosk",
];

const concreteVending = [
  "sanitary-vending-machine",
  "food-vending-machine",
];

const concreteSanitation = [
  "electronic-eco-toilet",
  "bio-digester",
  "green-waste-reprocessor",
  "pet-bottle-shredder",
];

const concreteKitchen = [
  "kitchen-storage-racks",
  "dough-kneader",
  "atta-chakki",
  "vegetable-cutter",
];

const kioskSlugs = [...concreteKiosks, "computer-kiosk"];
const vendingSlugs = [...concreteVending, "vending-machines"];
const sanitationSlugs = concreteSanitation;
const kitchenSlugs = concreteKitchen;

const getDownloadItem = (item) => {
  if (typeof item === "string") {
    return { label: item };
  }

  return item;
};

function ProductPage({ product, onNavigateHome, onNavigateProduct }) {
  const galleryImages = useMemo(
    () => deduplicateImages(product.galleryImages?.length ? product.galleryImages : [{ src: product.image, alt: product.imageAlt }]),
    [product]
  );
  const [activeImage, setActiveImage] = useState(galleryImages[0]);
  const [modelsModalOpen, setModelsModalOpen] = useState(false);

  const isKiosk = kioskSlugs.includes(product.slug);
  const isVending = vendingSlugs.includes(product.slug);
  const isSanitation = sanitationSlugs.includes(product.slug);
  const isKitchen = kitchenSlugs.includes(product.slug);

  const otherProducts = useMemo(() => {
    let relatedSlugs = [];
    if (isVending) {
      // Show other vending machine + complementary food kiosk, water ATM (total 3 items)
      relatedSlugs = [
        ...concreteVending.filter((slug) => slug !== product.slug),
        "food-kiosk",
        "water-atm-kiosk",
        "ticket-kiosk",
      ];
    } else if (isKiosk) {
      // Show top 3 other relevant kiosks/vending solutions
      relatedSlugs = [
        ...concreteKiosks.filter((slug) => slug !== product.slug),
        "food-vending-machine",
      ];
    } else if (isSanitation) {
      relatedSlugs = concreteSanitation.filter((slug) => slug !== product.slug);
    } else if (isKitchen) {
      relatedSlugs = concreteKitchen.filter((slug) => slug !== product.slug);
    } else {
      relatedSlugs = productPageList.map((item) => item.slug).filter((slug) => slug !== product.slug);
    }

    // Deduplicate and limit strictly to 3 products
    const uniqueSlugs = Array.from(new Set(relatedSlugs))
      .filter((slug) => slug !== product.slug)
      .slice(0, 3);
    return uniqueSlugs.map((slug) => productPages[slug]).filter(Boolean);
  }, [product.slug, isKiosk, isVending, isSanitation, isKitchen]);

  const relatedHeading = useMemo(() => {
    if (isVending) return "Other Vending & Kiosk Solutions";
    if (isKiosk) return "Other Kiosk Solutions";
    if (isSanitation) return "Other Sanitation & Waste Solutions";
    if (isKitchen) return "Other Kitchen & Food Processing Equipment";
    return "Other Product Categories";
  }, [isKiosk, isVending, isSanitation, isKitchen]);

  useEffect(() => {
    setActiveImage(galleryImages[0]);
    setModelsModalOpen(false);
  }, [galleryImages, product.slug]);

  useEffect(() => {
    if (!modelsModalOpen) return undefined;

    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setModelsModalOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.body.style.touchAction = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modelsModalOpen]);

  const hasSpecs = Boolean(product.specifications?.length);
  const hasModelsButton = product.slug === "green-waste-reprocessor" && hasSpecs;
  const showBrochureButton = product.slug === "electronic-eco-toilet";



  return (
    <div className="product-category-page">
      <section className="product-category-breadcrumb">
        <div className="container">
          <button type="button" onClick={() => onNavigateHome("home")}>
            <Home size={14} /> Home
          </button>
          <ChevronRight size={14} />
          <button type="button" onClick={() => onNavigateHome("products")}>Products</button>
          <ChevronRight size={14} />
          <span>{product.title}</span>
        </div>
      </section>

      <section className="product-category-hero" data-product={product.slug}>
        <div className="container product-category-hero-grid">
          <div className="product-category-media" data-reveal>
            <figure className="product-category-main-image">
              <img src={activeImage.src} alt={activeImage.alt} loading="eager" decoding="async" fetchpriority="high" />
            </figure>
            {galleryImages.length > 1 && (
              <div className="product-category-thumbs" aria-label={`${product.title} images`}>
                {galleryImages.map((image) => (
                  <button
                    className={activeImage.src === image.src ? "is-active" : ""}
                    type="button"
                    onClick={() => setActiveImage(image)}
                    key={image.id || image.src}
                  >
                    <img src={image.src} alt="" loading="lazy" decoding="async" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="product-category-copy" data-reveal>
            <h1>{product.title}</h1>
            <strong>{product.subtitle}</strong>
            <p>{product.summary}</p>
            <ul className="product-category-checks">
              {(product.heroPoints ?? []).map((point) => (
                <li key={point}><CheckCircle2 size={17} /> <span>{point}</span></li>
              ))}
            </ul>
            <div className="product-category-actions">
              {hasModelsButton && (
                <button
                  className="button primary"
                  type="button"
                  onClick={() => setModelsModalOpen(true)}
                >
                  <SlidersHorizontal size={17} /> Model
                </button>
              )}
              {showBrochureButton && (
                <a
                  className="button primary"
                  href={product.brochureUrl || "/brochures/smart-buddy-electronic-eco-toilet.pdf"}
                  download={product.brochureFilename || `${product.slug || "brochure"}.pdf`}
                >
                  <Download size={17} /> Download Brochure
                </a>
              )}
              <button
                className={`button ${(hasModelsButton || showBrochureButton) ? "outline-dark" : "primary"}`}
                type="button"
                onClick={() => onNavigateHome("contact")}
              >
                Enquire Now
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="product-category-info">
        <div className="container product-category-info-grid">
          {(product.infoCards ?? []).map((card) => {
            const Icon = infoIcons[card.type] ?? Wrench;

            return (
              <article className="product-category-info-card" data-reveal="card" key={card.title}>
                <Icon size={28} />
                <div>
                  <h2>{card.title}</h2>
                  <p>{card.text}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>


      <section className="product-category-more">
        <div className="container">
          <div className="product-category-more-heading">
            <h2>{relatedHeading}</h2>
            <button type="button" onClick={() => onNavigateHome("products")}>
              View all products <ArrowRight size={16} />
            </button>
          </div>
          <div className="product-category-more-grid">
            {otherProducts.map((item) => (
              <button type="button" onClick={() => onNavigateProduct(item.slug)} key={item.slug}>
                <img src={item.image} alt={item.imageAlt} loading="lazy" decoding="async" />
                <span>{item.subtitle}</span>
                <strong>{item.title}</strong>
              </button>
            ))}
          </div>
        </div>
      </section>

      {modelsModalOpen && hasModelsButton && (
        <div className="modal-backdrop" onMouseDown={() => setModelsModalOpen(false)}>
          <article
            className="product-modal product-models-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-models-modal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              type="button"
              onClick={() => setModelsModalOpen(false)}
              aria-label="Close model list"
            >
              <X />
            </button>
            <span className="solution-tag">Available Models</span>
            <h2 id="product-models-modal-title">{product.title}</h2>
            <p className="product-models-modal-sub">
              Select from standard capacities ranging from 25 kg/day to 2000 kg/day.
            </p>
            <div className="product-category-table-wrap product-models-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{product.specificationColumns?.[0] || "Model No."}</th>
                    <th>{product.specificationColumns?.[1] || "Capacity (KG/Day)"}</th>
                  </tr>
                </thead>
                <tbody>
                  {product.specifications.map((spec, index) => (
                    <tr key={`modal-${spec.label}-${index}`}>
                      <th>{spec.label}</th>
                      <td>{spec.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="product-models-modal-actions">
              <button
                className="button primary"
                type="button"
                onClick={() => {
                  setModelsModalOpen(false);
                  onNavigateHome("contact");
                }}
              >
                Enquire Now <ArrowRight size={17} />
              </button>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}

export default ProductPage;
