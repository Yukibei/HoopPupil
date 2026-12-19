package hoop.ballshow.market.store;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;

public final class StoreProduct {
    private final String code;
    private final String type;
    private final int index;
    private final String name;
    private final String category;
    private final BigDecimal price;
    private final String color;
    private final List<String> sizes;

    public StoreProduct(String type, int index, String name, String category,
                        int price, String color, String... sizes) {
        this(type, index, name, category, price, color, true, sizes);
    }

    public StoreProduct(String type, int index, String name, String category,
                        int price, String color, boolean basketBrand, String... sizes) {
        this.code = "LT-" + type + "-" + index;
        this.type = type;
        this.index = index;
        this.name = basketBrand ? "篮途·" + name : name;
        this.category = category;
        this.price = BigDecimal.valueOf(price).setScale(2);
        this.color = color;
        this.sizes = Collections.unmodifiableList(Arrays.asList(sizes.clone()));
    }

    public String getCode() { return code; }
    public String getType() { return type; }
    public int getIndex() { return index; }
    public String getName() { return name; }
    public String getCategory() { return category; }
    public BigDecimal getPrice() { return price; }
    public String getColor() { return color; }
    public List<String> getSizes() { return sizes; }
}
