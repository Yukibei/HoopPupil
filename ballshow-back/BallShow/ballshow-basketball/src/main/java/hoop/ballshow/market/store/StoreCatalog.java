package hoop.ballshow.market.store;

import hoop.ballshow.common.exception.ServiceException;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class StoreCatalog {
    private final Map<String, StoreProduct> products = new LinkedHashMap<>();

    public StoreCatalog() {
        jacket(0, "冰川三层冲锋衣", "硬壳系列", 289, "冰川蓝");
        jacket(1, "赤焰风暴雨衣", "防雨系列", 259, "赤焰橙");
        jacket(2, "松林抓绒连帽衫", "抓绒系列", 149, "松针绿");
        jacket(3, "雪线保暖硬壳", "硬壳系列", 319, "雪原白");
        jacket(4, "巅峰轻暖羽绒服", "轻暖系列", 349, "深岩灰");
        jacket(5, "冰川半拉链抓绒", "抓绒系列", 129, "冰川蓝");
        jacket(6, "疾雨轻量外套", "防雨系列", 199, "赤焰橙");
        jacket(7, "松林徒步硬壳", "硬壳系列", 229, "松针绿");
        jacket(8, "雪线弹力软壳", "软壳系列", 179, "雪原白");
        jacket(9, "高山长款棉服", "保暖系列", 299, "岩层灰");
        shoe(0, "冰川中帮徒步鞋", 899, "冰川蓝");
        shoe(1, "赤焰皮面徒步鞋", 999, "赤焰橙");
        shoe(2, "松林防水徒步鞋", 929, "松针绿");
        shoe(3, "雪线轻量登山鞋", 859, "雪原白");
        shoe(4, "岩层越野跑鞋", 799, "深岩灰");
        shoe(5, "冰川越野跑鞋", 799, "冰川蓝");
        shoe(6, "松林轻量徒步鞋", 759, "松针绿");
        shoe(7, "赤焰缓震越野鞋", 829, "赤焰橙");
        shoe(8, "岩层高帮徒步鞋", 899, "岩层灰");
        bag(0, "巅峰32L双肩包", 459, "冰川蓝");
        bag(1, "赤焰28L训练包", 429, "赤焰橙");
        bag(2, "松林30L背包", 439, "松针绿");
        bag(3, "雪线40L旅行袋", 369, "雪原白");
        bag(4, "岩层40L运动包", 369, "深岩灰");
        bag(5, "双拼轻便托特包", 199, "雪原白 / 深岩灰");
        bag(6, "松林60L远征包", 499, "松针绿");
        bag(7, "冰川22L日行包", 329, "冰川蓝");
        bag(8, "赤焰40L训练袋", 369, "赤焰橙");
        cap(0, "冰川训练帽", 129, "冰川蓝");
        cap(1, "赤焰训练帽", 129, "赤焰橙");
        cap(2, "松林训练帽", 129, "松针绿");
        cap(3, "雪线训练帽", 129, "雪原白");
        cap(4, "岩层训练帽", 129, "深岩灰");
        cap(5, "冰川针织帽", 119, "冰川蓝");
        cap(6, "赤焰针织帽", 119, "赤焰橙");
        cap(7, "松林针织帽", 119, "松针绿");
        cap(8, "雪线针织帽", 119, "雪原白");
        cap(9, "岩层针织帽", 119, "深岩灰");
        cap(10, "松林网眼帽", 139, "松针绿");
        cap(11, "冰川网眼帽", 139, "冰川蓝");
        runway(0, "Air Jordan 12 Retro", 149, true);
        runway(1, "Tshirt", 199, false);
        runway(2, "Sweatshirt", 199, false);
        runway(3, "Tatum 5 Orbit", 149, true);
        runway(4, "Hoodie Black", 199, false);
        runway(5, "Sweatshirt Plus", 199, false);
        runway(6, "Hoodie", 199, false);
        runway(7, "Luka 5", 149, true);
    }

    public List<StoreProduct> list() { return new ArrayList<>(products.values()); }

    public StoreProduct get(String code) {
        StoreProduct product = products.get(code);
        if (product == null) throw new ServiceException("商品不存在或已下架");
        return product;
    }

    private void add(StoreProduct product) { products.put(product.getCode(), product); }
    private void jacket(int i, String name, String category, int price, String color) {
        add(new StoreProduct("jacket", i, name, category, price, color, "XS", "S", "M", "L", "XL"));
    }
    private void shoe(int i, String name, int price, String color) {
        add(new StoreProduct("shoes", i, name, "徒步鞋", price, color, "7", "8", "9", "10", "11"));
    }
    private void bag(int i, String name, int price, String color) {
        add(new StoreProduct("bags", i, name, "运动包", price, color));
    }
    private void cap(int i, String name, int price, String color) {
        add(new StoreProduct("caps", i, name, "运动帽饰", price, color, "S/M", "L/XL"));
    }
    private void runway(int i, String name, int price, boolean shoe) {
        add(new StoreProduct("runway", i, name, shoe ? "Shoes" : "Apparel", price,
            "", false, shoe ? new String[] {"40", "41", "42", "43", "44", "45", "46"}
                : new String[] {"S", "L", "M", "XL"}));
    }
}
