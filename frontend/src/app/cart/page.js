import CartCheckoutClient from "@/components/cart/CartCheckoutClient";

export const metadata = {
  title: "Cart & Order Request | Lucky Hardwares",
  description:
    "Review your hardware items, adjust quantities, and submit a quick guest order request to Lucky Hardwares.",
};

export default function CartPage() {
  return (
    <div className="bg-offwhite py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <CartCheckoutClient />
      </div>
    </div>
  );
}
