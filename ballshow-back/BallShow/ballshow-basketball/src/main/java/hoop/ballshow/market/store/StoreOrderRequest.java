package hoop.ballshow.market.store;

import javax.validation.constraints.Max;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;

public class StoreOrderRequest {
    @NotBlank @Size(max = 32)
    private String productCode;
    @Size(max = 16)
    private String size;
    @NotNull @Min(1) @Max(9)
    private Integer quantity;
    @NotBlank @Size(min = 10, max = 500)
    private String address;

    public String getProductCode() { return productCode; }
    public void setProductCode(String productCode) { this.productCode = productCode; }
    public String getSize() { return size; }
    public void setSize(String size) { this.size = size; }
    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
}
