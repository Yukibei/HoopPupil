package hoop.ballshow.market.store;

import hoop.ballshow.payment.domain.BballOrder;
import java.math.BigDecimal;

public class StoreOrder extends BballOrder {
    private BigDecimal unitPrice;
    private Integer quantity;
    private String color;
    private String size;
    private String address;

    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
    public String getSize() { return size; }
    public void setSize(String size) { this.size = size; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public boolean isPaid() { return Integer.valueOf(STATUS_PAID).equals(getStatus()); }
    public Integer getOrderStatus() { return getStatus(); }
}
